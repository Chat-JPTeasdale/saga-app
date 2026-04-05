import type { FamilySaga } from "~/lib/ai/schemas/family-saga";

export const CUSTOM_TIMELINE_EVENTS = [
	{
		year: "2020",
		title: "The Stolen Truck",
		description: "When a moving van went missing, we found more than we lost",
		icon: "truck",
		fullStory:
			"Lisa had always been the family's anchor, the one who made every house a home. When they moved to Portland for her new teaching job, she was determined to create a fresh start. But when their moving truck was stolen, her carefully planned transition crumbled. In the chaos, the Chen family next door not only offered their guest house but helped track down the truck. As Lisa settled into their new home, she discovered a secret room behind the bookshelf, filled with letters from the 1940s.",
	},
	{
		year: "2021",
		title: "The Ghost Town Inn",
		description: "A wrong turn led to a right place, and a family legacy",
		icon: "mountain",
		fullStory:
			"Robert had always been the family's navigator, both literally and figuratively. When he decided to take a shortcut through the Rockies, he was confident in his ability to lead his family to their destination. But the wrong turn that led them to the ghost town of Silver Creek became a journey none of them expected.",
	},
	{
		year: "2022",
		title: "The Dancing Photographer",
		description: "When the power went out, the love story lit up",
		icon: "heart",
		fullStory:
			"Maya had spent months planning the perfect golden anniversary celebration for her grandparents, Jack and Eleanor. As their oldest granddaughter, she felt the weight of creating a moment that would honor their 50 years of love.",
	},
	{
		year: "2023",
		title: "The Power of Sarah",
		description: "A blackout brought light to our darkest hour",
		icon: "baby",
		fullStory:
			"James had always been the practical one in the family, the one who planned for every contingency. When his wife went into labor, he had everything prepared: the hospital bag, the car seat, even a backup route to the hospital.",
	},
	{
		year: "2024",
		title: "The Fireworks Reunion",
		description: "Sometimes it takes a bang to mend what's broken",
		icon: "home",
		fullStory:
			"Sarah had spent three years avoiding family gatherings, ever since the bitter argument with her brother Michael over the family business. When Grandma Margaret's annual reunion invitation arrived, she almost declined - until she learned Michael wouldn't be there.",
	},
];

export const SAMPLE_SAGA: FamilySaga = {
	stories: [
		{
			emojiIcon: "truck",
			date: new Date("2019-06-15"),
			title: "The Great Moving Day Adventure",
			storyText:
				"It was supposed to be a simple move from Chicago to Portland. Lisa had everything planned down to the minute - boxes labeled, movers scheduled, even snacks packed for the road trip. But when the moving truck disappeared somewhere between Illinois and Oregon, our carefully orchestrated plan turned into the adventure of a lifetime.\n\nThe truck driver, it turned out, had taken a scenic route through Colorado to visit his girlfriend. Meanwhile, we arrived in Portland with nothing but our suitcases and a growing sense of panic. That's when the Chen family next door stepped in.\n\nLisa always said that sometimes the best journeys are the ones you never planned to take.",
		},
		{
			emojiIcon: "magnifying_glass",
			date: new Date("2020-03-22"),
			title: "The Secret Room Discovery",
			storyText:
				"Three months into the pandemic lockdown, boredom had reached epic proportions. The kids had exhausted every Netflix show, Lisa had reorganized every closet twice, and I had started talking to the houseplants. That's when Emma, our youngest, made the discovery that would change everything.\n\nBehind the bookshelf was a small room, untouched for decades. Inside, we found a treasure trove: dozens of letters tied with faded ribbons, old photographs, and a journal dating back to 1943.",
		},
	],
};
