import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createdAt, id } from "../helpers";
import { users } from "./users";

export const magicLogins = pgTable("magic_logins", {
	id: id(),
	userId: integer("user_id")
		.notNull()
		.references(() => users.id, { onDelete: "cascade" }),
	token: text("token").notNull().unique(),
	expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
	createdAt: createdAt(),
});

export type MagicLogin = typeof magicLogins.$inferSelect;
export type NewMagicLogin = typeof magicLogins.$inferInsert;
