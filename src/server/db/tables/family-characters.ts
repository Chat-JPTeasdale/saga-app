import { integer, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, id, publicId } from "../helpers";
import { families } from "./families";

export const familyCharacters = pgTable("family_characters", {
	id: id(),
	publicId: publicId(),
	familyId: integer("family_id")
		.notNull()
		.references(() => families.id, { onDelete: "cascade" }),
	name: text("name").notNull(),
	description: text("description").notNull(),
	createdAt: createdAt(),
});

export type FamilyCharacter = typeof familyCharacters.$inferSelect;
export type NewFamilyCharacter = typeof familyCharacters.$inferInsert;
