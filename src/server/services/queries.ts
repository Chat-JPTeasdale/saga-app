import { and, eq } from "drizzle-orm";
import type { AppDb } from "../db";
import {
	type Family,
	type FamilyCharacter,
	families,
	familyCharacters,
	magicLogins,
	type Transcript,
	transcripts,
	type User,
	userFamilies,
	users,
} from "../db/schema";
import { sendInvitation } from "./sendgrid";
import { getSubscriptionStatus, type SubscriptionStatus } from "./subscription";

export interface FamilyWithDetails extends Family {
	users: User[];
	characters: FamilyCharacter[];
	transcripts: Transcript[];
	subscriptionStatus: SubscriptionStatus;
	numDeletedTranscripts: number;
}

interface QueryResult {
	family: Family;
	user: User;
	transcript: Transcript | null;
	character: FamilyCharacter | null;
}

export async function getFamilyWithDetails(
	db: AppDb,
	userId: number,
	familyId: number | null | undefined,
): Promise<FamilyWithDetails | null> {
	if (!familyId) {
		return null;
	}

	const result = (await db
		.select({
			family: families,
			user: users,
			transcript: transcripts,
			character: familyCharacters,
		})
		.from(families)
		.innerJoin(userFamilies, eq(families.id, userFamilies.familyId))
		.innerJoin(users, eq(userFamilies.userId, users.id))
		.leftJoin(familyCharacters, eq(families.id, familyCharacters.familyId))
		.leftJoin(transcripts, eq(families.id, transcripts.familyId))
		.where(eq(families.id, familyId))
		.orderBy(transcripts.createdAt)) as QueryResult[];

	if (result.length === 0) {
		return null;
	}

	const currentUser = result.find((r) => r.user.id === userId);
	if (!currentUser) {
		return null;
	}

	const family = result[0].family;

	if (!family.joinToken) {
		const joinToken = crypto.randomUUID();
		await db
			.update(families)
			.set({ joinToken })
			.where(eq(families.id, family.id));
		family.joinToken = joinToken;
	}

	const uniqueUsers = [
		...new Map(result.map((r) => [r.user.id, r.user])).values(),
	];
	const uniqueCharacters = [
		...new Map(
			result
				.filter((r) => r.character?.id)
				.map((r) => [r.character?.id, r.character!]),
		).values(),
	];
	const uniqueTranscripts = [
		...new Map(
			result
				.filter((r) => r.transcript?.id)
				.map((r) => [r.transcript?.id, r.transcript!]),
		).values(),
	];

	const subscriptionStatus = getSubscriptionStatus(
		uniqueTranscripts.length,
		family.paidUntil,
		family.subscriptionId,
	);

	const activeTranscripts = uniqueTranscripts.filter((t) => !t.deletedAt);
	const numDeletedTranscripts = uniqueTranscripts.filter(
		(t) => t.deletedAt,
	).length;

	return {
		...family,
		users: uniqueUsers,
		characters: uniqueCharacters,
		transcripts: activeTranscripts,
		numDeletedTranscripts,
		subscriptionStatus,
	};
}

export async function createUserIfNotExists(
	db: AppDb,
	email: string,
	opts: Partial<{
		firstName: string | null;
		activeFamilyId: number | null;
	}> = {},
): Promise<User | null> {
	const [existingUser] = await db
		.select()
		.from(users)
		.where(eq(users.email, email));
	if (existingUser) {
		return existingUser;
	}

	const [newUser] = await db
		.insert(users)
		.values({ email, ...opts })
		.returning();

	return newUser;
}

export async function addUserToFamily(
	db: AppDb,
	userId: number,
	familyId: number,
): Promise<void> {
	await db
		.insert(userFamilies)
		.values({ userId, familyId })
		.onConflictDoNothing();
}

export async function userGetFamily(
	db: AppDb,
	userId: number,
	familyId: number,
): Promise<Family | null> {
	const [res] = await db
		.select()
		.from(families)
		.innerJoin(userFamilies, eq(families.id, userFamilies.familyId))
		.where(and(eq(families.id, familyId), eq(userFamilies.userId, userId)));
	if (!res) return null;
	return res.families;
}

export async function createMagicLogin(
	db: AppDb,
	userId: number,
): Promise<string> {
	const MAGIC_LOGIN_EXPIRATION_TIME = 1000 * 60 * 60 * 24; // 24 hours
	const loginToken = crypto.randomUUID();
	await db.insert(magicLogins).values({
		userId,
		token: loginToken,
		expiresAt: new Date(Date.now() + MAGIC_LOGIN_EXPIRATION_TIME),
	});
	return loginToken;
}

export async function inviteUsers(
	db: AppDb,
	invitedBy: string,
	invitations: { email: string; name: string }[],
	family: Family,
	urlOrigin: string,
): Promise<void> {
	await Promise.all(
		invitations.map(async (invitation) => {
			const invitedUser = await createUserIfNotExists(db, invitation.email, {
				firstName: invitation.name,
				activeFamilyId: family.id,
			});

			if (invitedUser) {
				await addUserToFamily(db, invitedUser.id, family.id);
				const loginToken = await createMagicLogin(db, invitedUser.id);

				await sendInvitation({
					familyName: family.name,
					invitedBy: invitedBy || "a family member",
					name: invitation.name,
					email: invitation.email,
					loginLink: `${urlOrigin}/verify?token=${loginToken}`,
				});
			}
		}),
	);
}
