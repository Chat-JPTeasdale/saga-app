/**
 * Audio storage service for R2.
 *
 * Uses @aws-sdk/client-s3 + @aws-sdk/s3-request-presigner to generate
 * presigned URLs for Cloudflare R2. This approach works both in Workers
 * (production) and in local dev via wrangler.
 *
 * Non-HIPAA content: presigned R2 URLs are the correct serving approach.
 */

import {
	GetObjectCommand,
	PutObjectCommand,
	S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const UPLOAD_URL_EXPIRY_SECONDS = 600; // 10 minutes for upload
const PLAYBACK_URL_EXPIRY_SECONDS = 3600; // 1 hour for playback

function getR2Client(): S3Client {
	const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
	const accessKeyId = process.env.R2_ACCESS_KEY_ID;
	const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

	if (!accountId || !accessKeyId || !secretAccessKey) {
		throw new Error(
			"R2 credentials not configured: CLOUDFLARE_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY required",
		);
	}

	return new S3Client({
		region: "auto",
		endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
		credentials: {
			accessKeyId,
			secretAccessKey,
		},
	});
}

function getBucketName(): string {
	return process.env.R2_BUCKET_NAME || "saga-audio";
}

/**
 * Generates the R2 object key for a transcript's audio recording.
 * Format: families/{familyId}/transcripts/{transcriptId}/audio.webm
 */
export function getAudioObjectKey(
	familyId: number,
	transcriptId: number,
): string {
	return `families/${familyId}/transcripts/${transcriptId}/audio.webm`;
}

/**
 * Generates a presigned PUT URL for uploading audio to R2.
 * The client uploads directly to R2 using this URL.
 */
export async function getAudioUploadUrl(
	familyId: number,
	transcriptId: number,
): Promise<{ uploadUrl: string; audioKey: string }> {
	const client = getR2Client();
	const audioKey = getAudioObjectKey(familyId, transcriptId);

	const command = new PutObjectCommand({
		Bucket: getBucketName(),
		Key: audioKey,
		ContentType: "audio/webm",
	});

	const uploadUrl = await getSignedUrl(client, command, {
		expiresIn: UPLOAD_URL_EXPIRY_SECONDS,
	});

	return { uploadUrl, audioKey };
}

/**
 * Generates a presigned GET URL for playing back audio from R2.
 * Returns null if the transcript has no audio key.
 */
export async function getAudioPlaybackUrl(audioKey: string): Promise<string> {
	const client = getR2Client();

	const command = new GetObjectCommand({
		Bucket: getBucketName(),
		Key: audioKey,
	});

	return getSignedUrl(client, command, {
		expiresIn: PLAYBACK_URL_EXPIRY_SECONDS,
	});
}
