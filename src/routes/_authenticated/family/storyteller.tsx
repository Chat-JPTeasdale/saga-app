import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import { AudioStream } from "~/components/blocks/audio-stream";
import type { TranscriptSummary } from "~/lib/ai/schemas/transcript-summary";
import {
	getRandomPrompts,
	STORY_PROMPT_CATEGORY_LABELS,
} from "~/lib/constants/story-prompts";
import {
	addTranscriptAction,
	getAudioUploadUrlAction,
	getRealtimeToken,
	regenerateSagaAction,
	summarizeTranscriptAction,
	updateTranscriptAudioAction,
} from "~/server/functions/family";

export const Route = createFileRoute("/_authenticated/family/storyteller")({
	component: StorytellerPage,
});

function StorytellerPage() {
	const { family, user } = Route.useRouteContext();
	const [isStreaming, setIsStreaming] = useState(false);
	const [isInSession, setIsInSession] = useState(false);
	const [isSummarizing, setIsSummarizing] = useState(false);
	const [isUploadingTranscript, setIsUploadingTranscript] = useState(false);
	const [isTranscriptUploaded, setIsTranscriptUploaded] = useState(false);
	const [summary, setSummary] = useState<TranscriptSummary | null>(null);

	if (!family) return null;

	const characters = summary?.characters || [];
	const prompt = summary?.prompt || "";
	const suggestedPrompts = useMemo(() => getRandomPrompts(4), []);

	const handleTranscriptUpdate = useCallback(
		async (transcript: string) => {
			if (isSummarizing || !family) return;
			setIsSummarizing(true);
			try {
				const result = await summarizeTranscriptAction({
					data: {
						familyId: family.id,
						prompt: `
# Previous Summary (make as few changes as necessary)
${summary ? JSON.stringify(summary, null, 2) : ""}

# New Transcript
${transcript}
`,
					},
				});
				setSummary(result);
			} catch (e) {
				console.error(e);
			}
			setIsSummarizing(false);
		},
		[family, summary, isSummarizing],
	);

	const handleTranscriptFinish = useCallback(
		async (transcript: string, audioBlob: Blob | null) => {
			if (!family) return;

			if (transcript.length < 100) {
				window.alert(
					family.subscriptionStatus === "trial"
						? "Story is very short and will not be saved. It will not count towards your free stories."
						: "Story is very short and will not be saved. Please try again.",
				);
				setIsInSession(false);
				return;
			}

			setIsUploadingTranscript(true);
			try {
				const newCharacters = (summary?.characters || [])
					.filter((c) => !c.hasCharacterBeenMentionedInOtherTranscripts)
					.map((c) => ({
						name: c.name,
						description: c.description,
					}));

				const result = await addTranscriptAction({
					data: {
						familyId: family.id,
						content: transcript,
						newCharacters,
					},
				});

				// Upload audio to R2 if we have a recording and a transcript ID
				if (audioBlob && audioBlob.size > 0 && result.transcriptId) {
					try {
						const { uploadUrl, audioKey } = await getAudioUploadUrlAction({
							data: {
								familyId: family.id,
								transcriptId: result.transcriptId,
							},
						});

						await fetch(uploadUrl, {
							method: "PUT",
							body: audioBlob,
							headers: {
								"Content-Type": "audio/webm",
							},
						});

						// Update the transcript record with audio metadata
						await updateTranscriptAudioAction({
							data: {
								familyId: family.id,
								transcriptId: result.transcriptId,
								audioKey,
								audioSizeBytes: audioBlob.size,
							},
						});
					} catch (audioErr) {
						// Audio upload failure is non-fatal: transcript is already saved
						console.error("Audio upload failed:", audioErr);
					}
				}

				await regenerateSagaAction({
					data: { familyId: family.id },
				});

				setIsTranscriptUploaded(true);
			} catch (e) {
				console.error("Error adding transcript:", e);
			}
			setIsUploadingTranscript(false);
		},
		[family, summary],
	);

	const handleGetRealtimeToken = useCallback(async () => {
		if (!family) throw new Error("No family");
		return await getRealtimeToken({
			data: { familyId: family.id },
		});
	}, [family]);

	return (
		<div className="flex w-full flex-1 flex-col items-center justify-between p-10">
			<div className="flex w-full flex-col items-center justify-center gap-4">
				{isUploadingTranscript ? (
					<div className="mx-auto max-w-md">
						<div className="bg-accent border-border-secondary flex flex-col gap-4 rounded-lg border p-6 shadow-sm">
							<div className="flex items-center justify-center gap-2">
								<h1 className="text-primary text-3xl font-bold">
									Saving your story
								</h1>
							</div>
							<p className="text-secondary text-center text-base leading-relaxed">
								We're processing your transcript. This will just take a
								moment...
							</p>
						</div>
					</div>
				) : isTranscriptUploaded ? (
					<div className="mx-auto max-w-md">
						<div className="bg-accent border-border-secondary flex flex-col gap-4 rounded-lg border p-6 shadow-sm">
							<div className="flex items-center justify-center gap-2">
								<h1 className="text-primary text-3xl font-bold">
									Your transcript is saved!
								</h1>
							</div>
							<p className="text-secondary text-center text-base leading-relaxed">
								You can keep telling stories on this page, or navigate to{" "}
								<span className="font-bold">Read your Story</span> from the
								menu.
							</p>
						</div>
					</div>
				) : !isStreaming && !isInSession ? (
					<div className="mx-auto w-full max-w-2xl space-y-6">
						<div className="bg-accent border-border-secondary flex flex-col gap-3 rounded-lg border p-6 shadow-sm">
							<h1 className="text-primary text-center text-2xl font-bold">
								What story will you tell?
							</h1>
							<p className="text-secondary text-center text-base leading-relaxed">
								Tap "Begin your Story" below and start talking. Take your time
								-- you can pause and resume as you please.
							</p>
						</div>
						<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
							{suggestedPrompts.map((sp) => (
								<div
									key={sp.id}
									className="border-border rounded-lg border bg-white p-4 shadow-sm dark:bg-background-secondary"
								>
									<div className="text-primary mb-1 text-xs font-semibold uppercase tracking-wide">
										{STORY_PROMPT_CATEGORY_LABELS[sp.category]}
									</div>
									<p className="text-text-dark text-sm font-medium leading-snug">
										{sp.prompt}
									</p>
									<p className="text-text-muted mt-1 text-xs leading-relaxed">
										{sp.followUp}
									</p>
								</div>
							))}
						</div>
					</div>
				) : characters.length > 0 ? (
					<div className="w-full max-w-4xl space-y-3">
						<h3 className="font-display text-text-dark mb-4 w-full text-center text-lg font-semibold">
							Characters
						</h3>
						<div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
							{characters.map((character) => (
								<div
									key={character.name}
									className="border-border w-full rounded-md border bg-white dark:bg-background-secondary p-2 shadow-sm"
								>
									<div className="flex items-start gap-2">
										<div className="min-w-0 flex-1">
											<div className="mb-1 flex items-center gap-2">
												<h4 className="text-text-dark truncate text-sm font-medium">
													{character.name}
												</h4>
												{character.hasCharacterBeenMentionedInOtherTranscripts ? (
													<span className="text-2xs inline-flex items-center rounded-full bg-green-100 px-1.5 py-0.5 font-medium text-green-800 dark:bg-green-900/20 dark:text-green-400">
														Known
													</span>
												) : (
													<span className="bg-background-secondary text-text-muted text-2xs inline-flex items-center rounded-full px-1.5 py-0.5 font-medium">
														New
													</span>
												)}
											</div>
											<p className="text-secondary text-xs leading-relaxed">
												{character.description}
											</p>
										</div>
									</div>
								</div>
							))}
						</div>
						{prompt && (
							<>
								<h3 className="font-display text-text-dark mb-4 w-full text-center text-lg font-semibold">
									Prompt
								</h3>
								<p className="text-text-muted w-full text-center text-lg">
									{prompt}
								</p>
							</>
						)}
					</div>
				) : null}
			</div>

			<div className="flex w-full flex-col items-center justify-center gap-4">
				<AudioStream
					familyId={family.id}
					userName={user?.firstName || "Family Member"}
					isStreaming={isStreaming}
					onStreamingChange={(streaming) => {
						setIsStreaming(streaming);
						if (streaming) {
							setIsInSession(true);
							setSummary(null);
							setIsTranscriptUploaded(false);
						}
					}}
					onTranscriptUpdate={handleTranscriptUpdate}
					onTranscriptFinish={handleTranscriptFinish}
					getRealtimeToken={handleGetRealtimeToken}
				/>
				{family.subscriptionStatus !== "subscribed" && (
					<p className="text-text-muted text-sm">
						{family.subscriptionStatus === "trial" && (
							<>
								You have used {family.transcripts.length} of 5 free
								transcriptions.{" "}
								<Link
									to="/family/subscription"
									className="text-primary underline"
								>
									Subscribe
								</Link>
							</>
						)}
						{family.subscriptionStatus === "expired" && (
							<>
								Your membership has expired.{" "}
								<Link
									to="/family/subscription"
									className="text-primary underline"
								>
									Resubscribe
								</Link>
							</>
						)}
						{family.subscriptionStatus === "trial-expired" && (
							<>
								Your trial has expired.{" "}
								<Link
									to="/family/subscription"
									className="text-primary underline"
								>
									Subscribe
								</Link>
							</>
						)}
					</p>
				)}
			</div>
		</div>
	);
}
