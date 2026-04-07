import type Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { handleStripeWebhook, isHandledEvent } from "./stripe-webhook";

// Mock the stripe service module
vi.mock("./stripe", () => ({
	getStripe: vi.fn(() => ({
		subscriptions: {
			retrieve: vi.fn(),
		},
	})),
	getStripeWebhookSecret: vi.fn(() => "whsec_test"),
	getPaidUntil: vi.fn(() => new Date("2026-05-06T00:00:00Z")),
}));

// Import the mocked module so we can configure it per test
const stripeMock = await import("./stripe");

function makeMockDb() {
	const chainable = {
		set: vi.fn().mockReturnThis(),
		where: vi.fn().mockResolvedValue([]),
	};
	return {
		update: vi.fn(() => chainable),
		_chainable: chainable,
	};
}

function makeEvent(type: string, data: Record<string, unknown>): Stripe.Event {
	return {
		id: "evt_test",
		object: "event",
		type,
		data: { object: data },
		api_version: "2025-04-30.basil",
		created: Math.floor(Date.now() / 1000),
		livemode: false,
		pending_webhooks: 0,
		request: null,
	} as unknown as Stripe.Event;
}

describe("isHandledEvent", () => {
	it("returns true for invoice.paid", () => {
		expect(isHandledEvent("invoice.paid")).toBe(true);
	});

	it("returns true for invoice.payment_failed", () => {
		expect(isHandledEvent("invoice.payment_failed")).toBe(true);
	});

	it("returns true for customer.subscription.updated", () => {
		expect(isHandledEvent("customer.subscription.updated")).toBe(true);
	});

	it("returns true for customer.subscription.deleted", () => {
		expect(isHandledEvent("customer.subscription.deleted")).toBe(true);
	});

	it("returns false for unhandled events", () => {
		expect(isHandledEvent("charge.succeeded")).toBe(false);
		expect(isHandledEvent("customer.created")).toBe(false);
	});
});

describe("handleStripeWebhook", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("returns handled:false for unhandled event types", async () => {
		const db = makeMockDb();
		const event = makeEvent("charge.succeeded", {});
		const result = await handleStripeWebhook(
			db as ReturnType<typeof makeMockDb> as never,
			event,
		);
		expect(result).toEqual({ handled: false });
		expect(db.update).not.toHaveBeenCalled();
	});

	it("handles invoice.paid by updating family paidUntil", async () => {
		const db = makeMockDb();
		const mockSubscription = {
			id: "sub_123",
			metadata: { familyId: "42" },
			items: { data: [{ current_period_end: 1735689600 }] },
		};

		vi.mocked(stripeMock.getStripe).mockReturnValue({
			subscriptions: {
				retrieve: vi.fn().mockResolvedValue(mockSubscription),
			},
		} as never);

		const event = makeEvent("invoice.paid", {
			subscription: "sub_123",
		});

		const result = await handleStripeWebhook(
			db as ReturnType<typeof makeMockDb> as never,
			event,
		);
		expect(result).toEqual({ handled: true });
		expect(db.update).toHaveBeenCalled();
		expect(db._chainable.set).toHaveBeenCalledWith(
			expect.objectContaining({ subscriptionId: "sub_123" }),
		);
	});

	it("handles invoice.paid with no subscriptionId gracefully", async () => {
		const db = makeMockDb();
		const event = makeEvent("invoice.paid", {
			subscription: null,
		});

		const result = await handleStripeWebhook(
			db as ReturnType<typeof makeMockDb> as never,
			event,
		);
		expect(result).toEqual({ handled: false });
		expect(db.update).not.toHaveBeenCalled();
	});

	it("handles invoice.payment_failed without modifying database", async () => {
		const db = makeMockDb();
		const event = makeEvent("invoice.payment_failed", {
			subscription: "sub_123",
		});

		const result = await handleStripeWebhook(
			db as ReturnType<typeof makeMockDb> as never,
			event,
		);
		expect(result).toEqual({ handled: true });
		// Payment failure doesn't immediately revoke access
		expect(db.update).not.toHaveBeenCalled();
	});

	it("handles customer.subscription.updated for active subscription", async () => {
		const db = makeMockDb();
		const event = makeEvent("customer.subscription.updated", {
			id: "sub_123",
			status: "active",
			metadata: { familyId: "42" },
			items: { data: [{ current_period_end: 1735689600 }] },
		});

		const result = await handleStripeWebhook(
			db as ReturnType<typeof makeMockDb> as never,
			event,
		);
		expect(result).toEqual({ handled: true });
		expect(db.update).toHaveBeenCalled();
		expect(db._chainable.set).toHaveBeenCalledWith(
			expect.objectContaining({ subscriptionId: "sub_123" }),
		);
	});

	it("handles customer.subscription.updated for past_due subscription", async () => {
		const db = makeMockDb();
		const event = makeEvent("customer.subscription.updated", {
			id: "sub_123",
			status: "past_due",
			metadata: { familyId: "42" },
			items: { data: [{ current_period_end: 1735689600 }] },
		});

		const result = await handleStripeWebhook(
			db as ReturnType<typeof makeMockDb> as never,
			event,
		);
		expect(result).toEqual({ handled: true });
		expect(db.update).toHaveBeenCalled();
		// past_due only updates subscriptionId, not paidUntil
		expect(db._chainable.set).toHaveBeenCalledWith({
			subscriptionId: "sub_123",
		});
	});

	it("handles customer.subscription.updated with no familyId", async () => {
		const db = makeMockDb();
		const event = makeEvent("customer.subscription.updated", {
			id: "sub_123",
			status: "active",
			metadata: {},
			items: { data: [{ current_period_end: 1735689600 }] },
		});

		const result = await handleStripeWebhook(
			db as ReturnType<typeof makeMockDb> as never,
			event,
		);
		expect(result).toEqual({ handled: true });
		expect(db.update).not.toHaveBeenCalled();
	});

	it("handles customer.subscription.deleted by removing subscriptionId", async () => {
		const db = makeMockDb();
		const event = makeEvent("customer.subscription.deleted", {
			id: "sub_123",
			metadata: { familyId: "42" },
			items: { data: [{ current_period_end: 1735689600 }] },
		});

		const result = await handleStripeWebhook(
			db as ReturnType<typeof makeMockDb> as never,
			event,
		);
		expect(result).toEqual({ handled: true });
		expect(db.update).toHaveBeenCalled();
		expect(db._chainable.set).toHaveBeenCalledWith({
			subscriptionId: null,
		});
	});

	it("handles customer.subscription.deleted with no familyId", async () => {
		const db = makeMockDb();
		const event = makeEvent("customer.subscription.deleted", {
			id: "sub_123",
			metadata: {},
			items: { data: [{ current_period_end: 1735689600 }] },
		});

		const result = await handleStripeWebhook(
			db as ReturnType<typeof makeMockDb> as never,
			event,
		);
		expect(result).toEqual({ handled: true });
		expect(db.update).not.toHaveBeenCalled();
	});
});
