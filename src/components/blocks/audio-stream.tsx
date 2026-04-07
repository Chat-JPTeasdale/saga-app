import { useCallback, useEffect, useRef, useState } from "react";

interface AudioStreamProps {
	familyId: number;
	userName: string;
	isStreaming: boolean;
	onStreamingChange: (streaming: boolean) => void;
	onTranscriptUpdate: (transcript: string) => void;
	onTranscriptFinish: (transcript: string, audioBlob: Blob | null) => void;
	getRealtimeToken: () => Promise<{ client_secret: { value: string } }>;
}

export function AudioStream({
	familyId,
	userName,
	isStreaming,
	onStreamingChange,
	onTranscriptUpdate,
	onTranscriptFinish,
	getRealtimeToken,
}: AudioStreamProps) {
	const [status, setStatus] = useState("Disconnected");
	const [error, setError] = useState<string | null>(null);
	const cleanupRef = useRef<(() => void) | null>(null);
	const transcriptRef = useRef("");
	const currentSpeakerRef = useRef<"Saga" | "User" | null>(null);
	const mediaRecorderRef = useRef<MediaRecorder | null>(null);
	const audioChunksRef = useRef<Blob[]>([]);
	const recordingStartTimeRef = useRef<number>(0);

	const startStreaming = useCallback(async () => {
		try {
			setStatus("Connecting...");
			setError(null);

			const mediaStream = await navigator.mediaDevices.getUserMedia({
				audio: {
					echoCancellation: true,
					noiseSuppression: true,
					autoGainControl: true,
				},
			});

			// Start MediaRecorder to capture user's audio in parallel with WebRTC
			audioChunksRef.current = [];
			recordingStartTimeRef.current = Date.now();
			const mediaRecorder = new MediaRecorder(mediaStream, {
				mimeType: MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
					? "audio/webm;codecs=opus"
					: "audio/webm",
			});
			mediaRecorder.ondataavailable = (event) => {
				if (event.data.size > 0) {
					audioChunksRef.current.push(event.data);
				}
			};
			mediaRecorder.start(1000); // Collect data every second
			mediaRecorderRef.current = mediaRecorder;

			const pc = new RTCPeerConnection();

			const audioEl = document.createElement("audio");
			audioEl.autoplay = true;
			pc.ontrack = (e) => {
				audioEl.srcObject = e.streams[0];
			};

			pc.addTrack(mediaStream.getTracks()[0]);

			const dc = pc.createDataChannel("oai-events");
			dc.addEventListener("message", (e) => {
				const event = JSON.parse(e.data);

				if (
					event.type === "conversation.item.input_audio_transcription.completed"
				) {
					if (currentSpeakerRef.current !== "User") {
						transcriptRef.current += `\n\n${userName}:\n`;
						currentSpeakerRef.current = "User";
					}
					transcriptRef.current += event.transcript;
				} else if (event.type === "response.audio_transcript.done") {
					if (currentSpeakerRef.current !== "Saga") {
						transcriptRef.current += "\n\nSaga:\n";
						currentSpeakerRef.current = "Saga";
					}
					transcriptRef.current += event.transcript;
				}
				onTranscriptUpdate(transcriptRef.current);
			});

			const voiceData = await getRealtimeToken();
			const EPHEMERAL_KEY = voiceData.client_secret.value;

			const offer = await pc.createOffer();
			await pc.setLocalDescription(offer);

			const baseUrl = "https://api.openai.com/v1/realtime";
			const model = "gpt-4o-realtime-preview-2024-12-17";
			const sdpResponse = await fetch(`${baseUrl}?model=${model}`, {
				method: "POST",
				body: offer.sdp,
				headers: {
					Authorization: `Bearer ${EPHEMERAL_KEY}`,
					"Content-Type": "application/sdp",
				},
			});

			await pc.setRemoteDescription({
				type: "answer",
				sdp: await sdpResponse.text(),
			});

			cleanupRef.current = () => {
				pc.close();
				for (const track of mediaStream.getTracks()) {
					track.stop();
				}

				// Stop MediaRecorder and collect the final audio blob
				let audioBlob: Blob | null = null;
				const recorder = mediaRecorderRef.current;
				if (recorder && recorder.state !== "inactive") {
					recorder.stop();
				}
				if (audioChunksRef.current.length > 0) {
					audioBlob = new Blob(audioChunksRef.current, {
						type: "audio/webm",
					});
				}
				mediaRecorderRef.current = null;

				onStreamingChange(false);
				onTranscriptFinish(transcriptRef.current, audioBlob);
				setStatus("Disconnected");
				transcriptRef.current = "";
				currentSpeakerRef.current = null;
				audioChunksRef.current = [];
			};

			setStatus("Connected.");
			onStreamingChange(true);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Failed to start streaming");
			setStatus("Error");
		}
	}, [
		userName,
		onTranscriptUpdate,
		onTranscriptFinish,
		onStreamingChange,
		getRealtimeToken,
	]);

	const stopStreaming = useCallback(() => {
		if (cleanupRef.current) {
			cleanupRef.current();
			cleanupRef.current = null;
		}
	}, []);

	useEffect(() => {
		return () => {
			if (cleanupRef.current) {
				cleanupRef.current();
			}
		};
	}, []);

	return (
		<div className="flex w-full flex-col gap-4">
			<button
				type="button"
				onClick={isStreaming ? stopStreaming : startStreaming}
				className={`w-full rounded-lg px-6 py-3 font-medium transition-all flex items-center justify-center gap-2 shadow-lg ${
					isStreaming
						? "bg-red-500 text-white hover:bg-red-600"
						: "bg-primary text-background hover:bg-primary-hover"
				}`}
				disabled={status === "Connecting..."}
			>
				{isStreaming ? (
					<>
						<span className="h-3 w-3 rounded-full bg-white animate-pulse" />
						Finish your Story
					</>
				) : (
					"Begin your Story"
				)}
			</button>
			{error && (
				<div className="text-red-500 text-sm text-center bg-red-50 dark:bg-red-900/20 rounded-md p-2">
					{error}
				</div>
			)}
		</div>
	);
}
