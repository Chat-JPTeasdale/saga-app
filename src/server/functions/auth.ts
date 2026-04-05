import { createServerFn } from "@tanstack/start";
import { addMinutes } from "date-fns";
import { and, desc, eq, gte } from "drizzle-orm";
import { deleteCookie, getCookie, setCookie } from "vinxi/http";
import {
	LoginRequestSchema,
	LoginVerifyRequestSchema,
} from "../../lib/schemas/login-schema";
import { createDb } from "../db";
import { families, loginAttempts, magicLogins, users } from "../db/schema";
import {
	createSession,
	generateSessionToken,
	invalidateSession,
	SESSION_COOKIE_NAME,
	type SessionUser,
	validateSessionToken,
} from "../services/auth";
import { addUserToFamily, createUserIfNotExists } from "../services/queries";
import { sendVerificationCode } from "../services/sendgrid";

function getDb() {
	const url = process.env.DATABASE_URL;
	if (!url) throw new Error("DATABASE_URL is not set");
	return createDb(url);
}

export const getSession = createServerFn({ method: "GET" }).handler(
	async (): Promise<{ user: SessionUser | null }> => {
		const token = getCookie(SESSION_COOKIE_NAME);
		if (!token) {
			return { user: null };
		}

		const db = getDb();
		const { user, session } = await validateSessionToken(db, token);

		if (!session) {
			deleteCookie(SESSION_COOKIE_NAME);
			return { user: null };
		}

		return { user };
	},
);

export const loginAction = createServerFn({ method: "POST" })
	.validator((data: { email: string }) => LoginRequestSchema.parse(data))
	.handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
		const db = getDb();
		const { email } = data;

		const [lastLoginAttempt] = await db
			.select()
			.from(loginAttempts)
			.where(eq(loginAttempts.email, email))
			.orderBy(desc(loginAttempts.createdAt))
			.limit(1);

		if (
			lastLoginAttempt &&
			lastLoginAttempt.createdAt > addMinutes(new Date(), -1)
		) {
			return { ok: false, error: "Too many login attempts" };
		}

		const code: string[] = [];
		for (let i = 0; i < 6; i++) {
			code.push(String(Math.floor(Math.random() * 10)));
		}
		const codeString = code.join("");

		await db.insert(loginAttempts).values({
			email,
			code: codeString,
			expiresAt: addMinutes(new Date(), 10),
		});

		await sendVerificationCode(email, codeString);

		return { ok: true };
	});

export const confirmLoginAction = createServerFn({ method: "POST" })
	.validator(
		(data: {
			email: string;
			code: string;
			familyToken?: string;
			name?: string;
		}) => LoginVerifyRequestSchema.parse(data),
	)
	.handler(
		async ({
			data,
		}): Promise<{ ok: boolean; error?: string; redirect?: string }> => {
			const db = getDb();
			const { email, code, familyToken, name } = data;

			const [loginAttempt] = await db
				.select()
				.from(loginAttempts)
				.where(
					and(
						eq(loginAttempts.email, email),
						eq(loginAttempts.code, code),
						gte(loginAttempts.expiresAt, new Date()),
					),
				)
				.orderBy(desc(loginAttempts.createdAt))
				.limit(1);

			if (!loginAttempt) {
				return { ok: false, error: "Invalid code" };
			}

			await db.delete(loginAttempts).where(eq(loginAttempts.email, email));

			const user = await createUserIfNotExists(db, email, {
				firstName: name || null,
			});
			if (!user) {
				return { ok: false, error: "Failed to create user" };
			}

			// If joining a family via token
			if (familyToken) {
				const [family] = await db
					.select()
					.from(families)
					.where(eq(families.joinToken, familyToken));

				if (family) {
					await addUserToFamily(db, user.id, family.id);
					await db
						.update(users)
						.set({ activeFamilyId: family.id })
						.where(eq(users.id, user.id));
				}
			}

			const sessionToken = generateSessionToken();
			const session = await createSession(db, sessionToken, user.id);

			setCookie(SESSION_COOKIE_NAME, sessionToken, {
				expires: session.expiresAt,
				path: "/",
				httpOnly: true,
				sameSite: "lax",
				secure: process.env.NODE_ENV === "production",
			});

			return { ok: true, redirect: "/family" };
		},
	);

export const logoutAction = createServerFn({ method: "POST" }).handler(
	async (): Promise<{ ok: boolean }> => {
		const token = getCookie(SESSION_COOKIE_NAME);
		if (!token) {
			return { ok: true };
		}

		const db = getDb();
		const { session } = await validateSessionToken(db, token);

		if (session) {
			await invalidateSession(db, session.id);
		}

		deleteCookie(SESSION_COOKIE_NAME);
		return { ok: true };
	},
);

export const verifyMagicLogin = createServerFn({ method: "GET" })
	.validator((data: { token: string }) => data)
	.handler(
		async ({
			data,
		}): Promise<{
			ok: boolean;
			error?: string;
		}> => {
			const db = getDb();
			const { token } = data;

			const [magicLogin] = await db
				.select()
				.from(magicLogins)
				.where(eq(magicLogins.token, token));

			if (!magicLogin) {
				return { ok: false, error: "Invalid token" };
			}

			if (magicLogin.expiresAt < new Date()) {
				return { ok: false, error: "Token expired" };
			}

			const sessionToken = generateSessionToken();
			const session = await createSession(db, sessionToken, magicLogin.userId);

			setCookie(SESSION_COOKIE_NAME, sessionToken, {
				expires: session.expiresAt,
				path: "/",
				httpOnly: true,
				sameSite: "lax",
				secure: process.env.NODE_ENV === "production",
			});

			return { ok: true };
		},
	);
