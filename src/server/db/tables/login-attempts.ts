import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createdAt, id } from "../helpers";

export const loginAttempts = pgTable("login_attempts", {
	id: id(),
	email: text("email").notNull(),
	type: text("type").notNull().default("otp"),
	code: text("code").notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
	createdAt: createdAt(),
});

export type LoginAttempt = typeof loginAttempts.$inferSelect;
export type NewLoginAttempt = typeof loginAttempts.$inferInsert;
