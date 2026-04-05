import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { id } from "../helpers";
import { users } from "./users";

export const sessions = pgTable("sessions", {
	id: id(),
	sessionToken: text("session_token").notNull().unique(),
	userId: integer("user_id")
		.notNull()
		.references(() => users.id, { onDelete: "cascade" }),
	expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
