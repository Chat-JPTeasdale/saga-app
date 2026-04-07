/**
 * Story prompt library for helping users who don't know what to talk about.
 * Organized into categories for easier browsing.
 * These prompts are designed to elicit rich, narrative-worthy stories.
 */

export interface StoryPrompt {
	id: string;
	category: StoryPromptCategory;
	prompt: string;
	followUp: string;
}

export type StoryPromptCategory =
	| "childhood"
	| "family-traditions"
	| "love-and-relationships"
	| "adventures"
	| "turning-points"
	| "funny-stories"
	| "heritage"
	| "lessons-learned";

export const STORY_PROMPT_CATEGORY_LABELS: Record<StoryPromptCategory, string> =
	{
		childhood: "Childhood Memories",
		"family-traditions": "Family Traditions",
		"love-and-relationships": "Love and Relationships",
		adventures: "Adventures",
		"turning-points": "Turning Points",
		"funny-stories": "Funny Stories",
		heritage: "Heritage and Roots",
		"lessons-learned": "Lessons Learned",
	};

export const STORY_PROMPTS: StoryPrompt[] = [
	// Childhood
	{
		id: "childhood-1",
		category: "childhood",
		prompt: "What is your earliest memory?",
		followUp:
			"Think about where you were, who was there, and what made it stick with you.",
	},
	{
		id: "childhood-2",
		category: "childhood",
		prompt: "What was your childhood home like?",
		followUp:
			"Describe the rooms, the neighborhood, and the feeling of being there.",
	},
	{
		id: "childhood-3",
		category: "childhood",
		prompt:
			"Who was your best friend growing up, and what did you do together?",
		followUp: "Tell us about a specific day or adventure you had with them.",
	},
	{
		id: "childhood-4",
		category: "childhood",
		prompt: "What was the most trouble you got into as a kid?",
		followUp: "How did it happen, and what were the consequences?",
	},

	// Family Traditions
	{
		id: "traditions-1",
		category: "family-traditions",
		prompt: "What holiday tradition is most special to your family?",
		followUp: "Describe a specific year when it was particularly memorable.",
	},
	{
		id: "traditions-2",
		category: "family-traditions",
		prompt: "What recipe has been passed down in your family?",
		followUp:
			"Who taught it to you, and what's the story behind why it matters?",
	},
	{
		id: "traditions-3",
		category: "family-traditions",
		prompt: "What did your family do together on weekends?",
		followUp: "Is there one weekend that stands out more than the rest?",
	},

	// Love and Relationships
	{
		id: "love-1",
		category: "love-and-relationships",
		prompt: "How did your parents (or grandparents) meet?",
		followUp: "What details make their story unique or surprising?",
	},
	{
		id: "love-2",
		category: "love-and-relationships",
		prompt: "Tell the story of a proposal or wedding in your family.",
		followUp:
			"What went wrong, what went right, and what was the most emotional moment?",
	},
	{
		id: "love-3",
		category: "love-and-relationships",
		prompt: "Who in your family has had the most interesting love story?",
		followUp: "What made it dramatic, funny, or surprising?",
	},

	// Adventures
	{
		id: "adventure-1",
		category: "adventures",
		prompt:
			"Tell us about a family vacation that went completely off the rails.",
		followUp: "What was supposed to happen, and what actually happened?",
	},
	{
		id: "adventure-2",
		category: "adventures",
		prompt: "Has your family ever gotten lost somewhere?",
		followUp:
			"Where were you headed, how did you get lost, and how did you find your way?",
	},
	{
		id: "adventure-3",
		category: "adventures",
		prompt: "What is the bravest thing someone in your family has ever done?",
		followUp: "Set the scene: where, when, and what was at stake?",
	},

	// Turning Points
	{
		id: "turning-1",
		category: "turning-points",
		prompt: "What is a moment that changed your family's life forever?",
		followUp:
			"What was life like before and after, and how did the family respond?",
	},
	{
		id: "turning-2",
		category: "turning-points",
		prompt: "Tell us about a time your family moved somewhere new.",
		followUp: "What did you leave behind, and what did you find?",
	},
	{
		id: "turning-3",
		category: "turning-points",
		prompt:
			"What was the hardest decision someone in your family ever had to make?",
		followUp: "What were the options, and what happened as a result?",
	},

	// Funny Stories
	{
		id: "funny-1",
		category: "funny-stories",
		prompt:
			"What is the funniest thing that has ever happened at a family gathering?",
		followUp: "Who was involved, and does the family still laugh about it?",
	},
	{
		id: "funny-2",
		category: "funny-stories",
		prompt:
			"What is the most embarrassing thing a family member has done in public?",
		followUp: "How did everyone react in the moment?",
	},
	{
		id: "funny-3",
		category: "funny-stories",
		prompt:
			"Has anyone in your family ever had a spectacular fail at cooking, driving, or fixing something?",
		followUp: "Walk us through the disaster step by step.",
	},

	// Heritage
	{
		id: "heritage-1",
		category: "heritage",
		prompt: "Where did your family come from originally?",
		followUp: "Do you know the story of how they got to where you grew up?",
	},
	{
		id: "heritage-2",
		category: "heritage",
		prompt: "What family heirloom or object tells a story?",
		followUp: "Where did it come from, who owned it, and why is it important?",
	},
	{
		id: "heritage-3",
		category: "heritage",
		prompt:
			"What is something your grandparents experienced that you can barely imagine?",
		followUp: "How did it shape them, and how has that shaped your family?",
	},

	// Lessons Learned
	{
		id: "lessons-1",
		category: "lessons-learned",
		prompt: "What is the best advice a family member ever gave you?",
		followUp: "When did they say it, and how has it affected your life?",
	},
	{
		id: "lessons-2",
		category: "lessons-learned",
		prompt:
			"What mistake did someone in your family make that taught the whole family a lesson?",
		followUp: "What happened, and what did everyone learn from it?",
	},
	{
		id: "lessons-3",
		category: "lessons-learned",
		prompt:
			"What would you want your great-grandchildren to know about your life?",
		followUp: "Pick one moment or lesson that captures who you are.",
	},
];

/**
 * Returns a random selection of prompts, one per category.
 * Used for the "suggested stories" display before recording.
 */
export function getRandomPrompts(count = 4): StoryPrompt[] {
	const categories = Object.keys(
		STORY_PROMPT_CATEGORY_LABELS,
	) as StoryPromptCategory[];

	// Shuffle categories
	const shuffled = [...categories].sort(() => Math.random() - 0.5);

	const selected: StoryPrompt[] = [];
	for (const category of shuffled) {
		if (selected.length >= count) break;
		const categoryPrompts = STORY_PROMPTS.filter(
			(p) => p.category === category,
		);
		const randomPrompt =
			categoryPrompts[Math.floor(Math.random() * categoryPrompts.length)];
		if (randomPrompt) {
			selected.push(randomPrompt);
		}
	}

	return selected;
}
