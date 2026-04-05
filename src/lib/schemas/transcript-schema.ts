import { z } from "zod";

export const CreateTranscriptSchema = z.object({
	content: z.string().describe("The transcript content"),
	newCharacters: z.array(
		z.object({
			name: z.string().describe("The person's name"),
			description: z
				.string()
				.describe(
					"A very brief description of the person. 5-7 words. Mostly about how they relate to the storyteller or other main character in the story.",
				),
		}),
	),
});

export type CreateTranscriptRequest = z.infer<typeof CreateTranscriptSchema>;
