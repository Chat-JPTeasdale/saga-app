import { z } from "zod";

export const TranscriptSummarySchema = z.object({
	characters: z
		.array(
			z.object({
				name: z.string().describe("The person's name"),
				description: z
					.string()
					.describe(
						"A very brief description of the person. 5-7 words. Mostly about how they relate to the storyteller or other main character in the story.",
					),
				hasCharacterBeenMentionedInOtherTranscripts: z
					.boolean()
					.describe(
						"Whether this person has been mentioned in other transcripts besides this one. Set to true if the person has the same name as someone in the system prompt.",
					),
			}),
		)
		.describe(
			"People who are in the current transcript. Do not include people who are not mentioned in the transcript.",
		),
	prompt: z
		.string()
		.describe(
			"A short request for information that is missing from the transcript, based off the story circle.",
		),
	isStoryComplete: z
		.boolean()
		.describe(
			"When the transcript has all the components of a good story, set this to true",
		),
});

export type TranscriptSummary = z.infer<typeof TranscriptSummarySchema>;
