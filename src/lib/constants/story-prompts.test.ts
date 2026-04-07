import { describe, expect, it } from "vitest";
import {
	getRandomPrompts,
	STORY_PROMPT_CATEGORY_LABELS,
	STORY_PROMPTS,
	type StoryPromptCategory,
} from "./story-prompts";

describe("STORY_PROMPTS", () => {
	it("has at least one prompt per category", () => {
		const categories = Object.keys(
			STORY_PROMPT_CATEGORY_LABELS,
		) as StoryPromptCategory[];
		for (const category of categories) {
			const prompts = STORY_PROMPTS.filter((p) => p.category === category);
			expect(prompts.length).toBeGreaterThanOrEqual(1);
		}
	});

	it("has unique IDs for all prompts", () => {
		const ids = STORY_PROMPTS.map((p) => p.id);
		const uniqueIds = new Set(ids);
		expect(uniqueIds.size).toBe(ids.length);
	});

	it("every prompt has non-empty fields", () => {
		for (const prompt of STORY_PROMPTS) {
			expect(prompt.id.length).toBeGreaterThan(0);
			expect(prompt.prompt.length).toBeGreaterThan(0);
			expect(prompt.followUp.length).toBeGreaterThan(0);
			expect(prompt.category.length).toBeGreaterThan(0);
		}
	});

	it("every prompt category has a label", () => {
		const categories = new Set(STORY_PROMPTS.map((p) => p.category));
		for (const category of categories) {
			expect(STORY_PROMPT_CATEGORY_LABELS[category]).toBeDefined();
			expect(STORY_PROMPT_CATEGORY_LABELS[category].length).toBeGreaterThan(0);
		}
	});
});

describe("getRandomPrompts", () => {
	it("returns the requested number of prompts", () => {
		const prompts = getRandomPrompts(4);
		expect(prompts.length).toBe(4);
	});

	it("returns prompts from different categories", () => {
		const prompts = getRandomPrompts(4);
		const categories = new Set(prompts.map((p) => p.category));
		// Each prompt should be from a different category
		expect(categories.size).toBe(4);
	});

	it("returns fewer prompts if count exceeds categories", () => {
		const totalCategories = Object.keys(STORY_PROMPT_CATEGORY_LABELS).length;
		const prompts = getRandomPrompts(totalCategories + 5);
		expect(prompts.length).toBeLessThanOrEqual(totalCategories);
	});

	it("returns empty array when count is 0", () => {
		const prompts = getRandomPrompts(0);
		expect(prompts.length).toBe(0);
	});

	it("defaults to 4 prompts", () => {
		const prompts = getRandomPrompts();
		expect(prompts.length).toBe(4);
	});
});
