import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { FamilySaga } from "~/lib/ai/schemas/family-saga";

interface FamilySagaRendererProps {
	saga: FamilySaga;
	familyName?: string;
	isPreview?: boolean;
}

function formatDate(date: Date): string {
	return new Intl.DateTimeFormat("en-US", {
		year: "numeric",
		month: "long",
		day: "numeric",
	}).format(new Date(date));
}

export function FamilySagaRenderer({
	saga,
	familyName,
	isPreview = false,
}: FamilySagaRendererProps) {
	const sortedStories = saga.stories
		? [...saga.stories].sort(
				(a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
			)
		: [];

	const [visibleStories, setVisibleStories] = useState<number[]>([]);
	const [isLoaded, setIsLoaded] = useState(false);

	useEffect(() => {
		setIsLoaded(true);
		for (let index = 0; index < sortedStories.length; index++) {
			setTimeout(() => {
				setVisibleStories((prev) => [...prev, index]);
			}, index * 200);
		}
	}, [sortedStories.length]);

	return (
		<div className="family-saga-container min-h-screen p-4 font-sans">
			{isPreview && (
				<header className="saga-header relative mb-8 text-center">
					<div className="header-content mx-auto max-w-2xl py-8">
						<div className="border-border dark:border-border dark:bg-background-secondary m-8 flex flex-col items-center justify-center gap-4 rounded-lg border-2 bg-white p-4">
							<h2 className="font-display text-text-dark text-2xl font-bold">
								Saga Preview
							</h2>
							<p className="text-secondary text-lg">
								This is what your saga will look like once you start recording
								stories.
							</p>
							<Link
								to="/family/storyteller"
								className="border-text-muted bg-primary hover:bg-primary-hover cursor-pointer rounded-md border-2 p-2 px-4 text-white shadow-md transition-colors duration-300"
							>
								Record Your Stories
							</Link>
						</div>
					</div>
				</header>
			)}

			<main className="stories-container relative mx-auto max-w-4xl">
				<div className="bg-border-secondary absolute top-0 bottom-0 left-1/2 z-10 hidden w-1 -translate-x-1/2 transform md:block" />
				<div className="bg-border-secondary absolute top-0 bottom-0 left-6 z-10 w-1 md:hidden" />

				{sortedStories.map((story, index) =>
					visibleStories.includes(index) ? (
						<article
							key={`story-${story.title}`}
							className={`story-card relative mb-12 flex items-start gap-6 ${
								index % 2 === 0
									? "md:flex-row md:pr-[calc(50%+2rem)]"
									: "md:flex-row-reverse md:pl-[calc(50%+2rem)]"
							} flex-row pr-4 pl-16 md:pr-0 md:pl-0`}
						>
							<div className="border-primary absolute top-4 left-1/2 z-20 hidden h-12 w-12 -translate-x-1/2 transform items-center justify-center rounded-full border-4 bg-white shadow-lg md:flex dark:bg-background-secondary">
								<span className="text-xl">{story.emojiIcon}</span>
							</div>
							<div className="border-primary absolute top-4 left-6 z-20 flex h-10 w-10 -translate-x-1/2 transform items-center justify-center rounded-full border-4 bg-white shadow-lg md:hidden dark:bg-background-secondary">
								<span className="text-base">{story.emojiIcon}</span>
							</div>

							<div className="border-border relative flex-1 rounded-2xl border bg-white p-6 shadow-xl dark:bg-background-secondary">
								<div className="story-header mb-4">
									<time className="text-primary bg-accent mb-3 inline-block rounded-full px-3 py-1 text-sm font-semibold">
										{formatDate(story.date)}
									</time>
									<h2 className="font-display text-text-dark text-xl leading-tight font-semibold md:text-2xl">
										{story.title}
									</h2>
								</div>

								<div className="text-secondary leading-relaxed">
									{story.storyText.split("\n\n").map((paragraph) => (
										<p
											key={paragraph.substring(0, 30)}
											className="mb-4 text-base last:mb-0 md:text-lg"
										>
											{paragraph}
										</p>
									))}
								</div>
							</div>
						</article>
					) : null,
				)}
			</main>

			{visibleStories.length === sortedStories.length &&
				sortedStories.length > 0 && (
					<div className="relative mt-8 text-center">
						<div className="bg-primary mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full shadow-lg">
							<span className="text-base text-white">&#10024;</span>
						</div>
						<Link
							to="/family/storyteller"
							className="border-text-muted bg-primary hover:bg-primary-hover cursor-pointer rounded-md border-2 p-2 px-4 text-white shadow-md transition-colors duration-300"
						>
							Record More Stories
						</Link>
					</div>
				)}

			{sortedStories.length === 0 && isLoaded && (
				<div className="mx-auto max-w-lg px-8 py-16 text-center">
					<div className="mb-6 text-6xl">&#128214;</div>
					<h2 className="font-display text-text-dark mb-4 text-3xl font-semibold md:text-4xl">
						Your Family Saga Awaits
					</h2>
					<p className="text-text-muted text-base leading-relaxed md:text-lg">
						Start recording your family's stories to see them beautifully
						displayed here.
					</p>
				</div>
			)}
		</div>
	);
}
