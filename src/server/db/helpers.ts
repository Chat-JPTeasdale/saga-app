import { sql } from "drizzle-orm";
import { integer, pgPolicy, timestamp, uuid } from "drizzle-orm/pg-core";

/** Integer identity PK. Auto-incrementing, never exposed to clients. */
export function id() {
	return integer().primaryKey().generatedAlwaysAsIdentity();
}

/** Optional public UUID for external references. */
export function publicId() {
	return uuid("public_id").defaultRandom().notNull().unique();
}

/** Standard created_at timestamp. */
export function createdAt() {
	return timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
}

/** Standard updated_at timestamp. */
export function updatedAt() {
	return timestamp("updated_at", { withTimezone: true })
		.defaultNow()
		.notNull()
		.$onUpdate(() => new Date());
}

/** Soft-delete timestamp. Null means active. */
export function deletedAt() {
	return timestamp("deleted_at", { withTimezone: true });
}

/** RLS policy: hide soft-deleted rows from the visitor role. */
export function softDeletePolicy(tableName: string) {
	return pgPolicy(`${tableName}_soft_delete`, {
		as: "restrictive",
		for: "select",
		to: "authenticated",
		using: sql`deleted_at IS NULL`,
	});
}
