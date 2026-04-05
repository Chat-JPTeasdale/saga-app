import { integer, pgTable, primaryKey } from "drizzle-orm/pg-core";
import { createdAt, updatedAt } from "../helpers";
import { families } from "./families";
import { users } from "./users";

export const userFamilies = pgTable(
	"user_families",
	{
		userId: integer("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		familyId: integer("family_id")
			.notNull()
			.references(() => families.id, { onDelete: "cascade" }),
		createdAt: createdAt(),
		updatedAt: updatedAt(),
	},
	(table) => [primaryKey({ columns: [table.userId, table.familyId] })],
);

export type UserFamily = typeof userFamilies.$inferSelect;
export type NewUserFamily = typeof userFamilies.$inferInsert;
