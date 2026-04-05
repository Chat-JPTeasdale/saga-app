import { eq } from "drizzle-orm";
import { zodTextFormat } from "openai/helpers/zod.mjs";
import { FamilySagaSchema } from "../../lib/ai/schemas/family-saga";
import type { AppDb } from "../db";
import { families } from "../db/schema";
import { generateCompleteSagaSystemPrompt } from "./ai-contexts";
import { getOpenAI } from "./openai";
import type { FamilyWithDetails } from "./queries";

export async function generateAndSaveSaga(
	db: AppDb,
	family: FamilyWithDetails,
): Promise<string> {
	const openai = getOpenAI();

	const res = await openai.responses.create({
		model: "gpt-4o",
		input: [
			{
				role: "system",
				content: generateCompleteSagaSystemPrompt(family),
			},
			{
				role: "user",
				content: `Generate a saga for ${family.name} based on the following information:

## Members
${JSON.stringify(
	family.users.map((u) => u.firstName),
	null,
	2,
)}

## Transcripts
The following is a json object of transcripts by the group of people.

${JSON.stringify(family.transcripts, null, 2)}
`,
			},
		],
		text: {
			format: zodTextFormat(FamilySagaSchema, "saga"),
		},
		stream: false,
	});

	FamilySagaSchema.parse(JSON.parse(res.output_text));

	await db
		.update(families)
		.set({ saga: res.output_text })
		.where(eq(families.id, family.id));

	return res.output_text;
}
