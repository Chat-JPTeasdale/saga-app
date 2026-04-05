import { eq } from "drizzle-orm";
import type { AppDb } from "../db";
import { sessions, users } from "../db/schema";

const DAY_IN_MS = 1000 * 60 * 60 * 24;

export const SESSION_COOKIE_NAME = "auth-session";

export function generateSessionToken(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(18));
	return btoa(String.fromCharCode(...bytes))
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=/g, "");
}

async function hashToken(token: string): Promise<string> {
	const encoder = new TextEncoder();
	const data = encoder.encode(token);
	const hashBuffer = await crypto.subtle.digest("SHA-256", data);
	const hashArray = Array.from(new Uint8Array(hashBuffer));
	return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function createSession(
	db: AppDb,
	token: string,
	userId: number,
): Promise<{ id: number; expiresAt: Date }> {
	const sessionToken = await hashToken(token);
	const expiresAt = new Date(Date.now() + DAY_IN_MS * 30);

	const [session] = await db
		.insert(sessions)
		.values({
			sessionToken,
			userId,
			expiresAt,
		})
		.returning({ id: sessions.id, expiresAt: sessions.expiresAt });

	return session;
}

export async function validateSessionToken(db: AppDb, token: string) {
	const sessionToken = await hashToken(token);

	const [result] = await db
		.select({
			user: {
				id: users.id,
				publicId: users.publicId,
				email: users.email,
				phone: users.phone,
				activeFamilyId: users.activeFamilyId,
				firstName: users.firstName,
			},
			session: sessions,
		})
		.from(sessions)
		.innerJoin(users, eq(sessions.userId, users.id))
		.where(eq(sessions.sessionToken, sessionToken));

	if (!result) {
		return { session: null, user: null };
	}

	const { session, user } = result;

	const sessionExpired = Date.now() >= session.expiresAt.getTime();
	if (sessionExpired) {
		await db.delete(sessions).where(eq(sessions.id, session.id));
		return { session: null, user: null };
	}

	const renewSession =
		Date.now() >= session.expiresAt.getTime() - DAY_IN_MS * 15;
	if (renewSession) {
		const newExpiresAt = new Date(Date.now() + DAY_IN_MS * 30);
		await db
			.update(sessions)
			.set({ expiresAt: newExpiresAt })
			.where(eq(sessions.id, session.id));
	}

	return { session, user };
}

export type SessionUser = NonNullable<
	Awaited<ReturnType<typeof validateSessionToken>>["user"]
>;

export async function invalidateSession(
	db: AppDb,
	sessionId: number,
): Promise<void> {
	await db.delete(sessions).where(eq(sessions.id, sessionId));
}
