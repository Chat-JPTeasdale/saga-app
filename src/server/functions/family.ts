import { createServerFn } from "@tanstack/start";
import { and, eq } from "drizzle-orm";
import { getCookie } from "vinxi/http";
import { InvitationRequestSchema } from "../../lib/schemas/invitation-schema";
import { CreateTranscriptSchema } from "../../lib/schemas/transcript-schema";
import { createDb } from "../db";
import {
	families,
	familyCharacters,
	transcripts,
	userFamilies,
	users,
} from "../db/schema";
import {
	getAudioPlaybackUrl,
	getAudioUploadUrl,
} from "../services/audio-storage";
import { SESSION_COOKIE_NAME, validateSessionToken } from "../services/auth";
import { generateAndSaveSaga } from "../services/generate-saga";
import { getOpenAI } from "../services/openai";
import {
	addUserToFamily,
	type FamilyWithDetails,
	getFamilyWithDetails,
	inviteUsers,
	userGetFamily,
} from "../services/queries";
import {
	getPaidUntil,
	getStripe,
	getSubscriptionPriceId,
} from "../services/stripe";
import { getSubscriptionStatus } from "../services/subscription";

function getDb() {
	const url = process.env.DATABASE_URL;
	if (!url) throw new Error("DATABASE_URL is not set");
	return createDb(url);
}

async function requireAuth() {
	const token = getCookie(SESSION_COOKIE_NAME);
	if (!token) throw new Error("Unauthorized");

	const db = getDb();
	const { user } = await validateSessionToken(db, token);
	if (!user) throw new Error("Unauthorized");

	return { db, user };
}

export const getActiveFamilyData = createServerFn({ method: "GET" }).handler(
	async (): Promise<{
		user: {
			id: number;
			publicId: string;
			firstName: string | null;
			activeFamilyId: number | null;
		};
		family: FamilyWithDetails | null;
	}> => {
		const { db, user } = await requireAuth();

		let activeFamilyId = user.activeFamilyId;

		if (!activeFamilyId) {
			const [uf] = await db
				.select()
				.from(userFamilies)
				.where(eq(userFamilies.userId, user.id))
				.limit(1);
			if (uf) {
				activeFamilyId = uf.familyId;
				await db
					.update(users)
					.set({ activeFamilyId })
					.where(eq(users.id, user.id));
			}
		}

		const family = await getFamilyWithDetails(db, user.id, activeFamilyId);

		return {
			user: {
				id: user.id,
				publicId: user.publicId,
				firstName: user.firstName,
				activeFamilyId,
			},
			family,
		};
	},
);

export const createFamilyAction = createServerFn({ method: "POST" })
	.validator((data: { familyName: string; firstName?: string }) => data)
	.handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
		const { db, user } = await requireAuth();
		const { familyName, firstName } = data;

		if (!familyName?.trim()) {
			return { ok: false, error: "Please provide a family name" };
		}

		const [family] = await db
			.insert(families)
			.values({ name: familyName.trim() })
			.returning();

		await addUserToFamily(db, user.id, family.id);

		const updateValues: Record<string, unknown> = {
			activeFamilyId: family.id,
		};
		if (firstName?.trim()) {
			updateValues.firstName = firstName.trim();
		}

		await db.update(users).set(updateValues).where(eq(users.id, user.id));

		return { ok: true };
	});

export const createFamilyWithInvitations = createServerFn({ method: "POST" })
	.validator(
		(data: {
			familyName: string;
			invitations: { name: string; email: string }[];
			origin: string;
		}) => data,
	)
	.handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
		const { db, user } = await requireAuth();
		const { familyName, invitations, origin } = data;

		if (!familyName?.trim()) {
			return { ok: false, error: "Please provide a family name" };
		}

		const [family] = await db
			.insert(families)
			.values({ name: familyName.trim() })
			.returning();

		await db
			.insert(userFamilies)
			.values({ userId: user.id, familyId: family.id });

		await db
			.update(users)
			.set({ activeFamilyId: family.id })
			.where(eq(users.id, user.id));

		if (invitations.length > 0) {
			await inviteUsers(db, user.firstName || "", invitations, family, origin);
		}

		return { ok: true };
	});

export const getUserFamilies = createServerFn({ method: "GET" }).handler(
	async () => {
		const { db, user } = await requireAuth();

		const userFamiliesList = await db
			.selectDistinct({
				id: families.id,
				publicId: families.publicId,
				name: families.name,
				createdAt: families.createdAt,
			})
			.from(families)
			.innerJoin(userFamilies, eq(families.id, userFamilies.familyId))
			.where(eq(userFamilies.userId, user.id))
			.orderBy(families.name);

		return {
			families: userFamiliesList,
			activeFamilyId: user.activeFamilyId,
		};
	},
);

export const switchFamilyAction = createServerFn({ method: "POST" })
	.validator((data: { familyId: number }) => data)
	.handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
		const { db, user } = await requireAuth();
		const { familyId } = data;

		const [membership] = await db
			.select()
			.from(userFamilies)
			.where(
				and(
					eq(userFamilies.userId, user.id),
					eq(userFamilies.familyId, familyId),
				),
			)
			.limit(1);

		if (!membership) {
			return {
				ok: false,
				error: "You are not a member of this family",
			};
		}

		await db
			.update(users)
			.set({ activeFamilyId: familyId })
			.where(eq(users.id, user.id));

		return { ok: true };
	});

export const addTranscriptAction = createServerFn({ method: "POST" })
	.validator(
		(data: {
			familyId: number;
			content: string;
			newCharacters: { name: string; description: string }[];
			audioKey?: string;
			audioDurationSeconds?: number;
			audioSizeBytes?: number;
		}) => {
			CreateTranscriptSchema.parse({
				content: data.content,
				newCharacters: data.newCharacters,
			});
			return data;
		},
	)
	.handler(
		async ({
			data,
		}): Promise<{
			ok: boolean;
			transcriptId?: number;
			family?: FamilyWithDetails | null;
			error?: string;
		}> => {
			const { db, user } = await requireAuth();
			const {
				familyId,
				content,
				newCharacters,
				audioKey,
				audioDurationSeconds,
				audioSizeBytes,
			} = data;

			const family = await userGetFamily(db, user.id, familyId);
			if (!family) {
				return { ok: false, error: "Family not found" };
			}

			const [transcript] = await db
				.insert(transcripts)
				.values({
					userId: user.id,
					familyId: family.id,
					content,
					audioKey: audioKey || null,
					audioDurationSeconds: audioDurationSeconds || null,
					audioSizeBytes: audioSizeBytes || null,
				})
				.returning({ id: transcripts.id });

			if (newCharacters.length > 0) {
				await db.insert(familyCharacters).values(
					newCharacters.map((c) => ({
						familyId: family.id,
						name: c.name,
						description: c.description,
					})),
				);
			}

			const familyWithDetails = await getFamilyWithDetails(
				db,
				user.id,
				familyId,
			);

			return {
				ok: true,
				transcriptId: transcript.id,
				family: familyWithDetails,
			};
		},
	);

export const deleteTranscriptAction = createServerFn({ method: "POST" })
	.validator((data: { familyId: number; transcriptId: number }) => data)
	.handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
		const { db, user } = await requireAuth();
		const { familyId, transcriptId } = data;

		const family = await userGetFamily(db, user.id, familyId);
		if (!family) {
			return { ok: false, error: "Family not found" };
		}

		await db
			.update(transcripts)
			.set({ deletedAt: new Date() })
			.where(
				and(
					eq(transcripts.id, transcriptId),
					eq(transcripts.familyId, familyId),
				),
			);

		return { ok: true };
	});

export const regenerateSagaAction = createServerFn({ method: "POST" })
	.validator((data: { familyId: number }) => data)
	.handler(
		async ({
			data,
		}): Promise<{
			ok: boolean;
			family?: FamilyWithDetails | null;
			error?: string;
		}> => {
			const { db, user } = await requireAuth();

			const family = await getFamilyWithDetails(db, user.id, data.familyId);
			if (!family) {
				return { ok: false, error: "Family not found" };
			}

			await generateAndSaveSaga(db, family);

			const updatedFamily = await getFamilyWithDetails(
				db,
				user.id,
				data.familyId,
			);

			return { ok: true, family: updatedFamily };
		},
	);

export const sendInvitationsAction = createServerFn({ method: "POST" })
	.validator(
		(data: {
			familyId: number;
			invitations: { email: string; name: string }[];
			origin: string;
		}) => {
			InvitationRequestSchema.parse({
				invitations: data.invitations,
			});
			return data;
		},
	)
	.handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
		const { db, user } = await requireAuth();
		const { familyId, invitations, origin } = data;

		const family = await userGetFamily(db, user.id, familyId);
		if (!family) {
			return { ok: false, error: "Family not found" };
		}

		await inviteUsers(db, user.firstName || "", invitations, family, origin);

		return { ok: true };
	});

export const updateCharacterAction = createServerFn({ method: "POST" })
	.validator(
		(data: { familyId: number; characterId: number; name: string }) => data,
	)
	.handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
		const { db, user } = await requireAuth();
		const { characterId, name } = data;

		const [character] = await db
			.select()
			.from(familyCharacters)
			.where(eq(familyCharacters.id, characterId))
			.limit(1);

		if (!character) {
			return { ok: false, error: "Character not found" };
		}

		const [access] = await db
			.select()
			.from(userFamilies)
			.where(
				and(
					eq(userFamilies.userId, user.id),
					eq(userFamilies.familyId, character.familyId),
				),
			)
			.limit(1);

		if (!access) {
			return { ok: false, error: "Unauthorized" };
		}

		await db
			.update(familyCharacters)
			.set({ name: name.trim() })
			.where(eq(familyCharacters.id, characterId));

		return { ok: true };
	});

export const deleteCharacterAction = createServerFn({ method: "POST" })
	.validator((data: { familyId: number; characterId: number }) => data)
	.handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
		const { db, user } = await requireAuth();
		const { characterId } = data;

		const [character] = await db
			.select()
			.from(familyCharacters)
			.where(eq(familyCharacters.id, characterId))
			.limit(1);

		if (!character) {
			return { ok: false, error: "Character not found" };
		}

		const [access] = await db
			.select()
			.from(userFamilies)
			.where(
				and(
					eq(userFamilies.userId, user.id),
					eq(userFamilies.familyId, character.familyId),
				),
			)
			.limit(1);

		if (!access) {
			return { ok: false, error: "Unauthorized" };
		}

		await db
			.delete(familyCharacters)
			.where(eq(familyCharacters.id, characterId));

		return { ok: true };
	});

export const updateUserAction = createServerFn({ method: "POST" })
	.validator((data: { firstName?: string }) => data)
	.handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
		const { db, user } = await requireAuth();

		await db.update(users).set(data).where(eq(users.id, user.id));

		return { ok: true };
	});

export const getRealtimeToken = createServerFn({ method: "GET" })
	.validator((data: { familyId: number }) => data)
	.handler(async ({ data }) => {
		const { db, user } = await requireAuth();
		const { familyId } = data;

		const family = await getFamilyWithDetails(db, user.id, familyId);
		if (!family) {
			throw new Error("Family not found");
		}

		const status = getSubscriptionStatus(
			family.transcripts.length,
			family.paidUntil,
			family.subscriptionId,
		);

		if (status === "trial-expired" || status === "expired") {
			throw new Error(
				status === "expired"
					? "Subscription expired"
					: "Free transcript limit reached",
			);
		}

		const openaiKey = process.env.OPENAI_API_KEY;
		if (!openaiKey) throw new Error("OPENAI_API_KEY is not set");

		const r = await fetch("https://api.openai.com/v1/realtime/sessions", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${openaiKey}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				model: "gpt-4o-realtime-preview-2024-12-17",
				modalities: ["text"],
				input_audio_transcription: {
					model: "whisper-1",
				},
				voice: "alloy",
				instructions:
					"Do not wait for the user to speak. You start the conversation. You are a kind biographer who is interviewing the family in order to document their family history. Be proactive and ask questions about significant / interesting family events.",
			}),
		});

		return await r.json();
	});

export const createSubscriptionCheckout = createServerFn({ method: "POST" })
	.validator((data: { familyId: number; origin: string }) => data)
	.handler(async ({ data }) => {
		const { db, user } = await requireAuth();
		const { familyId, origin } = data;

		const family = await getFamilyWithDetails(db, user.id, familyId);
		if (!family) {
			throw new Error("Family not found");
		}

		const stripe = getStripe();
		const priceId = getSubscriptionPriceId();

		const session = await stripe.checkout.sessions.create({
			mode: "subscription",
			line_items: [{ price: priceId, quantity: 1 }],
			success_url: `${origin}/family/subscription?payment_intent={CHECKOUT_SESSION_ID}`,
			subscription_data: {
				metadata: { familyId: String(familyId) },
				billing_cycle_anchor: family.paidUntil
					? Math.floor(family.paidUntil.getTime() / 1000)
					: undefined,
			},
			cancel_url: `${origin}/family`,
		});

		return { url: session.url };
	});

export const cancelSubscriptionAction = createServerFn({ method: "POST" })
	.validator((data: { familyId: number }) => data)
	.handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
		const { db, user } = await requireAuth();
		const { familyId } = data;

		const family = await getFamilyWithDetails(db, user.id, familyId);
		if (!family?.subscriptionId) {
			return { ok: false, error: "No subscription found" };
		}

		const stripe = getStripe();
		await stripe.subscriptions.cancel(family.subscriptionId);
		await db
			.update(families)
			.set({ subscriptionId: null })
			.where(eq(families.id, family.id));

		return { ok: true };
	});

export const handleSubscriptionReturn = createServerFn({ method: "GET" })
	.validator((data: { familyId: number; checkoutSessionId: string }) => data)
	.handler(async ({ data }) => {
		const { db, user } = await requireAuth();
		const { familyId, checkoutSessionId } = data;

		const stripe = getStripe();
		const session = await stripe.checkout.sessions.retrieve(checkoutSessionId);
		const subscriptionId = session.subscription as string;

		if (!subscriptionId) {
			return { status: "no_subscription" as const };
		}

		const subscription = await stripe.subscriptions.retrieve(subscriptionId);
		const metaFamilyId = subscription.metadata.familyId;

		if (!metaFamilyId) {
			return { status: "no_family_id" as const };
		}

		const paidUntil = getPaidUntil(subscription);
		await db
			.update(families)
			.set({ paidUntil, subscriptionId })
			.where(eq(families.id, Number(metaFamilyId)));

		return { status: "success" as const };
	});

export const getJoinFamilyData = createServerFn({ method: "GET" })
	.validator((data: { token: string }) => data)
	.handler(async ({ data }) => {
		const db = getDb();
		const { token } = data;

		const [family] = await db
			.select()
			.from(families)
			.where(eq(families.joinToken, token));

		if (!family) {
			return { error: "No family found with this token" as const };
		}

		// Check if user is logged in
		const sessionToken = getCookie(SESSION_COOKIE_NAME);
		if (sessionToken) {
			const { user } = await validateSessionToken(db, sessionToken);
			if (user) {
				await addUserToFamily(db, user.id, family.id);
				await db
					.update(users)
					.set({ activeFamilyId: family.id })
					.where(eq(users.id, user.id));
				return { redirect: "/family" as const };
			}
		}

		return {
			family: { name: family.name, token },
			needsLogin: true as const,
		};
	});

export const summarizeTranscriptAction = createServerFn({ method: "POST" })
	.validator((data: { familyId: number; prompt: string }) => data)
	.handler(async ({ data }) => {
		const { db, user } = await requireAuth();
		const { familyId, prompt } = data;

		const family = await getFamilyWithDetails(db, user.id, familyId);
		if (!family) {
			throw new Error("Family not found");
		}

		const openai = getOpenAI();
		const { getLiveSummarySystemPrompt } = await import(
			"../services/ai-contexts"
		);
		const { TranscriptSummarySchema } = await import(
			"../../lib/ai/schemas/transcript-summary"
		);
		const { zodTextFormat } = await import("openai/helpers/zod.mjs");

		const systemPrompt = getLiveSummarySystemPrompt(family);
		const userPrompt = `
<system>
The storyteller is: ${user.firstName}
</system>

This is the transcript. Nothing else is the transcript.
<transcript>
${prompt}
</transcript>
`;

		const res = await openai.responses.create({
			model: "gpt-4o-mini",
			input: [
				{ role: "developer", content: systemPrompt },
				{ role: "user", content: userPrompt },
			],
			text: {
				format: zodTextFormat(TranscriptSummarySchema, "summarize_transcript"),
			},
			stream: false,
		});

		return JSON.parse(res.output_text);
	});

export const getAudioUploadUrlAction = createServerFn({ method: "POST" })
	.validator((data: { familyId: number; transcriptId: number }) => data)
	.handler(
		async ({ data }): Promise<{ uploadUrl: string; audioKey: string }> => {
			const { db, user } = await requireAuth();
			const { familyId, transcriptId } = data;

			const family = await userGetFamily(db, user.id, familyId);
			if (!family) {
				throw new Error("Family not found");
			}

			return getAudioUploadUrl(familyId, transcriptId);
		},
	);

export const updateTranscriptAudioAction = createServerFn({ method: "POST" })
	.validator(
		(data: {
			familyId: number;
			transcriptId: number;
			audioKey: string;
			audioSizeBytes?: number;
			audioDurationSeconds?: number;
		}) => data,
	)
	.handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
		const { db, user } = await requireAuth();
		const {
			familyId,
			transcriptId,
			audioKey,
			audioSizeBytes,
			audioDurationSeconds,
		} = data;

		const family = await userGetFamily(db, user.id, familyId);
		if (!family) {
			return { ok: false, error: "Family not found" };
		}

		await db
			.update(transcripts)
			.set({
				audioKey,
				audioSizeBytes: audioSizeBytes || null,
				audioDurationSeconds: audioDurationSeconds || null,
			})
			.where(
				and(
					eq(transcripts.id, transcriptId),
					eq(transcripts.familyId, familyId),
				),
			);

		return { ok: true };
	});

export const getAudioPlaybackUrlAction = createServerFn({ method: "GET" })
	.validator((data: { familyId: number; transcriptId: number }) => data)
	.handler(async ({ data }): Promise<{ playbackUrl: string | null }> => {
		const { db, user } = await requireAuth();
		const { familyId, transcriptId } = data;

		const family = await getFamilyWithDetails(db, user.id, familyId);
		if (!family) {
			throw new Error("Family not found");
		}

		const transcript = family.transcripts.find((t) => t.id === transcriptId);
		if (!transcript?.audioKey) {
			return { playbackUrl: null };
		}

		const playbackUrl = await getAudioPlaybackUrl(transcript.audioKey);
		return { playbackUrl };
	});
