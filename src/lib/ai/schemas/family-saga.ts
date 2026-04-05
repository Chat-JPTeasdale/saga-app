import { z } from "zod";

export const FamilySagaSchema = z.object({
	stories: z.array(
		z
			.object({
				emojiIcon: z
					.string()
					.describe("A single emoji icon to represent the story"),
				date: z.coerce.date().describe("A best guess at the date of the story"),
				title: z
					.string()
					.describe(
						"A short, punchy title of the story contained within. As if it was the title of a book.",
					),
				storyText: z
					.string()
					.describe("Story told in the style of Dan Harmon's story circle."),
			})
			.describe(
				"Individual stories. Each story should be a single event. Each individual story should be told in the style of Dan Harmon's story circle.",
			),
	),
});

export type FamilySaga = z.infer<typeof FamilySagaSchema>;
