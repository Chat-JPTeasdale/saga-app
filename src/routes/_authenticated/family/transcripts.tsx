import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import {
	deleteTranscriptAction,
	getAudioPlaybackUrlAction,
} from "~/server/functions/family";

export const Route = createFileRoute("/_authenticated/family/transcripts")({
	component: TranscriptsPage,
});

function AudioPlayer({
	familyId,
	transcriptId,
}: {
	familyId: number;
	transcriptId: number;
}) {
	const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState(false);

	const loadAudio = useCallback(async () => {
		setLoading(true);
		setError(false);
		try {
			const result = await getAudioPlaybackUrlAction({
				data: { familyId, transcriptId },
			});
			setPlaybackUrl(result.playbackUrl);
		} catch {
			setError(true);
		}
		setLoading(false);
	}, [familyId, transcriptId]);

	if (error) {
		return <p className="text-text-muted text-sm">Failed to load audio</p>;
	}

	if (!playbackUrl) {
		return (
			<button
				type="button"
				onClick={loadAudio}
				disabled={loading}
				className="text-primary hover:text-primary-hover flex items-center gap-1.5 text-sm font-medium"
			>
				<svg
					className="h-4 w-4"
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
				>
					<path
						strokeLinecap="round"
						strokeLinejoin="round"
						strokeWidth="2"
						d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
					/>
					<path
						strokeLinecap="round"
						strokeLinejoin="round"
						strokeWidth="2"
						d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
					/>
				</svg>
				{loading ? "Loading..." : "Listen to the original"}
			</button>
		);
	}

	return (
		<audio controls className="mt-2 w-full" preload="metadata">
			<source src={playbackUrl} type="audio/webm" />
			<track kind="captions" />
		</audio>
	);
}

function TranscriptsPage() {
	const { family } = Route.useRouteContext();
	const [expandedId, setExpandedId] = useState<number | null>(null);

	if (!family) return null;

	const { transcripts } = family;

	function formatDate(timestamp: Date) {
		return new Date(timestamp).toLocaleDateString("en-US", {
			year: "numeric",
			month: "long",
			day: "numeric",
			hour: "numeric",
			minute: "numeric",
		});
	}

	function getPreview(content: string, maxLength = 100) {
		if (content.length <= maxLength) return content;
		return `${content.substring(0, maxLength).trim()}...`;
	}

	return (
		<div className="flex flex-col gap-6 p-6 md:p-8 overflow-y-auto">
			<div className="flex items-center justify-between">
				<h1 className="text-text-dark text-3xl font-bold">Transcripts</h1>
				<div className="text-text-muted text-sm">
					{transcripts.length} transcript
					{transcripts.length !== 1 ? "s" : ""}
				</div>
			</div>

			{transcripts.length === 0 ? (
				<div className="border-border flex flex-col items-center justify-center rounded-lg border p-12 text-center">
					<h2 className="text-text-dark mb-2 text-xl font-semibold">
						No transcripts yet
					</h2>
					<p className="text-text-muted">
						Start recording stories to see them here
					</p>
				</div>
			) : (
				<div className="space-y-4">
					{transcripts.map((transcript) => (
						<div
							key={transcript.id}
							className="border-border overflow-hidden rounded-lg border transition-all duration-200 hover:shadow-lg"
						>
							<div className="p-4">
								<div className="flex items-start justify-between gap-4">
									<button
										type="button"
										onClick={() =>
											setExpandedId(
												expandedId === transcript.id ? null : transcript.id,
											)
										}
										className="flex-1 rounded text-left"
									>
										<div className="flex items-start gap-3">
											<svg
												className={`text-text-muted mt-1 h-5 w-5 transition-transform duration-200 ${
													expandedId === transcript.id ? "rotate-90" : ""
												}`}
												fill="none"
												viewBox="0 0 24 24"
												stroke="currentColor"
											>
												<path
													strokeLinecap="round"
													strokeLinejoin="round"
													strokeWidth="2"
													d="M9 5l7 7-7 7"
												/>
											</svg>
											<div className="flex-1">
												<div className="flex items-center gap-2">
													<span className="text-text-muted mb-2 text-sm">
														{formatDate(transcript.createdAt)}
													</span>
													{transcript.audioKey && (
														<span className="mb-2 inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
															Audio
														</span>
													)}
												</div>
												<p className="text-text-dark whitespace-pre-wrap">
													{expandedId === transcript.id
														? transcript.content
														: getPreview(transcript.content)}
												</p>
											</div>
										</div>
									</button>

									<button
										type="button"
										onClick={async () => {
											if (
												confirm(
													"Are you sure you want to delete this transcript?",
												)
											) {
												await deleteTranscriptAction({
													data: {
														familyId: family.id,
														transcriptId: transcript.id,
													},
												});
											}
										}}
										className="text-text-muted p-2 hover:text-red-600"
										title="Delete transcript"
									>
										<svg
											className="h-5 w-5"
											fill="none"
											viewBox="0 0 24 24"
											stroke="currentColor"
										>
											<path
												strokeLinecap="round"
												strokeLinejoin="round"
												strokeWidth="2"
												d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
											/>
										</svg>
									</button>
								</div>

								{expandedId === transcript.id && (
									<div className="border-border mt-4 border-t pt-4">
										<div className="text-text-muted flex items-center gap-4 text-sm">
											<span>{transcript.content.split(" ").length} words</span>
											<span>{transcript.content.length} characters</span>
										</div>
										{transcript.audioKey && (
											<div className="mt-3">
												<AudioPlayer
													familyId={family.id}
													transcriptId={transcript.id}
												/>
											</div>
										)}
									</div>
								)}
							</div>
						</div>
					))}
				</div>
			)}

			{family.numDeletedTranscripts > 0 && (
				<div className="border-border mt-6 rounded-lg border p-4">
					<div className="text-text-muted flex items-center gap-2 text-sm">
						{family.numDeletedTranscripts} deleted transcript
						{family.numDeletedTranscripts !== 1 ? "s" : ""}
					</div>
				</div>
			)}
		</div>
	);
}
