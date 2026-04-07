/**
 * PostHog analytics instrumentation.
 *
 * Wraps PostHog JS SDK for client-side event tracking.
 * Events are only sent when POSTHOG_API_KEY is configured.
 *
 * Key events tracked:
 * - recording_started: user begins a story recording session
 * - recording_finished: user finishes a recording session
 * - transcript_saved: transcript is saved to the database
 * - audio_upload_started: audio upload to R2 begins
 * - audio_upload_completed: audio upload to R2 succeeds
 * - audio_upload_failed: audio upload to R2 fails
 * - audio_playback_started: user clicks to play back a recording
 * - saga_generated: saga is regenerated from transcripts
 * - subscription_checkout_started: user starts subscription checkout
 * - family_created: user creates a new family
 * - member_invited: user invites a family member
 * - story_prompt_viewed: user sees story prompt suggestions
 */

import posthog from "posthog-js";

let initialized = false;

export function initAnalytics(): void {
	if (initialized) return;

	if (typeof globalThis.window === "undefined") return;

	const apiKey = (globalThis as unknown as Record<string, unknown>)
		.__POSTHOG_API_KEY__ as string | undefined;
	if (!apiKey) return;

	posthog.init(apiKey, {
		api_host: "https://us.i.posthog.com",
		capture_pageview: true,
		capture_pageleave: true,
		autocapture: true,
		persistence: "localStorage",
	});

	initialized = true;
}

export function identifyUser(
	userId: string,
	properties?: Record<string, unknown>,
): void {
	if (!initialized) return;
	posthog.identify(userId, properties);
}

export function trackEvent(
	event: string,
	properties?: Record<string, unknown>,
): void {
	if (!initialized) return;
	posthog.capture(event, properties);
}

export function resetAnalytics(): void {
	if (!initialized) return;
	posthog.reset();
}
