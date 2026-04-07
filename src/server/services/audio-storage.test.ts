import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@aws-sdk/client-s3", () => {
	return {
		S3Client: class MockS3Client {
			constructor(_config: Record<string, unknown>) {
				// noop
			}
		},
		PutObjectCommand: class MockPutObjectCommand {
			constructor(public input: Record<string, unknown>) {}
		},
		GetObjectCommand: class MockGetObjectCommand {
			constructor(public input: Record<string, unknown>) {}
		},
	};
});

vi.mock("@aws-sdk/s3-request-presigner", () => ({
	getSignedUrl: vi.fn().mockResolvedValue("https://presigned-url.example.com"),
}));

// Import after mocks
import { getAudioObjectKey } from "./audio-storage";

describe("getAudioObjectKey", () => {
	it("generates correct key format for a transcript", () => {
		const key = getAudioObjectKey(42, 100);
		expect(key).toBe("families/42/transcripts/100/audio.webm");
	});

	it("generates different keys for different families", () => {
		const key1 = getAudioObjectKey(1, 100);
		const key2 = getAudioObjectKey(2, 100);
		expect(key1).not.toBe(key2);
	});

	it("generates different keys for different transcripts", () => {
		const key1 = getAudioObjectKey(42, 1);
		const key2 = getAudioObjectKey(42, 2);
		expect(key1).not.toBe(key2);
	});
});

describe("getAudioUploadUrl", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		process.env.CLOUDFLARE_ACCOUNT_ID = "test-account-id";
		process.env.R2_ACCESS_KEY_ID = "test-access-key";
		process.env.R2_SECRET_ACCESS_KEY = "test-secret-key";
	});

	it("returns an upload URL and audio key", async () => {
		const { getAudioUploadUrl } = await import("./audio-storage");
		const result = await getAudioUploadUrl(42, 100);
		expect(result.uploadUrl).toBe("https://presigned-url.example.com");
		expect(result.audioKey).toBe("families/42/transcripts/100/audio.webm");
	});
});

describe("getAudioPlaybackUrl", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		process.env.CLOUDFLARE_ACCOUNT_ID = "test-account-id";
		process.env.R2_ACCESS_KEY_ID = "test-access-key";
		process.env.R2_SECRET_ACCESS_KEY = "test-secret-key";
	});

	it("returns a playback URL for a valid audio key", async () => {
		const { getAudioPlaybackUrl } = await import("./audio-storage");
		const url = await getAudioPlaybackUrl(
			"families/42/transcripts/100/audio.webm",
		);
		expect(url).toBe("https://presigned-url.example.com");
	});
});
