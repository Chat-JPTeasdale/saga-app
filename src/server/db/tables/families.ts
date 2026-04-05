import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createdAt, id, publicId, updatedAt } from "../helpers";

export const families = pgTable("families", {
	id: id(),
	publicId: publicId(),
	name: text("name").notNull(),
	joinToken: text("join_token").unique(),
	subscriptionId: text("subscription_id"),
	paidUntil: timestamp("paid_until", { withTimezone: true }),
	saga: text("saga"),
	createdAt: createdAt(),
	updatedAt: updatedAt(),
});

export type Family = typeof families.$inferSelect;
export type NewFamily = typeof families.$inferInsert;
