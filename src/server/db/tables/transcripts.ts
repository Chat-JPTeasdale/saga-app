import { bigint, integer, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, deletedAt, id, publicId, updatedAt } from "../helpers";
import { families } from "./families";
import { users } from "./users";

export const transcripts = pgTable("transcripts", {
	id: id(),
	publicId: publicId(),
	familyId: integer("family_id")
		.notNull()
		.references(() => families.id, { onDelete: "cascade" }),
	userId: integer("user_id")
		.notNull()
		.references(() => users.id, { onDelete: "restrict" }),
	content: text("content").notNull(),
	audioKey: text("audio_key"),
	audioDurationSeconds: integer("audio_duration_seconds"),
	audioSizeBytes: bigint("audio_size_bytes", { mode: "number" }),
	createdAt: createdAt(),
	updatedAt: updatedAt(),
	deletedAt: deletedAt(),
});

export type Transcript = typeof transcripts.$inferSelect;
export type NewTranscript = typeof transcripts.$inferInsert;
