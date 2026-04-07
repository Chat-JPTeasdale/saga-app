import { describe, expect, it } from "vitest";
import { getSubscriptionStatus } from "./subscription";

describe("getSubscriptionStatus", () => {
	it("returns 'subscribed' when paid and has subscriptionId", () => {
		const future = new Date(Date.now() + 86400000);
		expect(getSubscriptionStatus(10, future, "sub_123")).toBe("subscribed");
	});

	it("returns 'will-expire' when paid but no subscriptionId", () => {
		const future = new Date(Date.now() + 86400000);
		expect(getSubscriptionStatus(10, future, null)).toBe("will-expire");
	});

	it("returns 'trial' when fewer than 5 transcripts and no payment", () => {
		expect(getSubscriptionStatus(3, null, null)).toBe("trial");
	});

	it("returns 'trial' when zero transcripts", () => {
		expect(getSubscriptionStatus(0, null, null)).toBe("trial");
	});

	it("returns 'trial' when undefined transcripts", () => {
		expect(getSubscriptionStatus(undefined, null, null)).toBe("trial");
	});

	it("returns 'trial-expired' when exactly 5 transcripts and no payment", () => {
		expect(getSubscriptionStatus(5, null, null)).toBe("trial-expired");
	});

	it("returns 'expired' when paidUntil is in the past and 5+ transcripts", () => {
		const past = new Date(Date.now() - 86400000);
		expect(getSubscriptionStatus(5, past, null)).toBe("expired");
	});

	it("returns 'expired' when paidUntil is in the past and more than 5 transcripts", () => {
		const past = new Date(Date.now() - 86400000);
		expect(getSubscriptionStatus(10, past, null)).toBe("expired");
	});

	it("returns 'trial-expired' when no paidUntil and more than 5 transcripts", () => {
		expect(getSubscriptionStatus(10, null, null)).toBe("trial-expired");
	});

	it("returns 'subscribed' when paid even with many transcripts", () => {
		const future = new Date(Date.now() + 86400000);
		expect(getSubscriptionStatus(100, future, "sub_123")).toBe("subscribed");
	});

	it("returns 'trial' at exactly 4 transcripts", () => {
		expect(getSubscriptionStatus(4, null, null)).toBe("trial");
	});
});
