import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createdAt, id, publicId, updatedAt } from "../helpers";
import { families } from "./families";

export const users = pgTable("users", {
	id: id(),
	publicId: publicId(),
	email: text("email").unique(),
	firstName: text("first_name"),
	phone: text("phone").unique(),
	birthday: timestamp("birthday", { withTimezone: true }),
	activeFamilyId: integer("active_family_id").references(() => families.id, {
		onDelete: "set null",
	}),
	createdAt: createdAt(),
	updatedAt: updatedAt(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
