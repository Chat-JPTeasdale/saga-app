export type SubscriptionStatus =
	| "subscribed"
	| "will-expire"
	| "expired"
	| "trial"
	| "trial-expired";

export function getSubscriptionStatus(
	numberOfTranscripts: number | undefined,
	paidUntil: Date | null | undefined,
	subscriptionId: string | null | undefined,
): SubscriptionStatus {
	if (paidUntil && paidUntil > new Date()) {
		return subscriptionId ? "subscribed" : "will-expire";
	}

	if (!numberOfTranscripts || numberOfTranscripts <= 5) {
		return "trial";
	}

	return paidUntil ? "expired" : "trial-expired";
}
