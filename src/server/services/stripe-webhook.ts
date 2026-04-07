import { eq } from "drizzle-orm";
import type Stripe from "stripe";
import type { AppDb } from "../db";
import { families } from "../db/schema";
import { getPaidUntil, getStripe, getStripeWebhookSecret } from "./stripe";

/**
 * Safely extracts the subscription ID from a Stripe event data object.
 * The subscription field can be a string ID or an expanded Subscription object
 * depending on the API version and expansion settings.
 */
function extractSubscriptionId(obj: Record<string, unknown>): string | null {
	const sub = obj.subscription;
	if (typeof sub === "string") return sub;
	if (sub && typeof sub === "object" && "id" in sub) {
		return (sub as { id: string }).id;
	}
	return null;
}

/**
 * Stripe webhook event types that we handle.
 * - invoice.paid: subscription renewed successfully
 * - invoice.payment_failed: renewal payment failed
 * - customer.subscription.updated: subscription status changed (e.g. trial -> active)
 * - customer.subscription.deleted: subscription cancelled or expired
 */
const HANDLED_EVENTS = [
	"invoice.paid",
	"invoice.payment_failed",
	"customer.subscription.updated",
	"customer.subscription.deleted",
] as const;

type HandledEventType = (typeof HANDLED_EVENTS)[number];

export function isHandledEvent(type: string): type is HandledEventType {
	return (HANDLED_EVENTS as readonly string[]).includes(type);
}

export async function constructStripeEvent(
	payload: string,
	signature: string,
): Promise<Stripe.Event> {
	const stripe = getStripe();
	const webhookSecret = getStripeWebhookSecret();
	return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
}

export async function handleStripeWebhook(
	db: AppDb,
	event: Stripe.Event,
): Promise<{ handled: boolean }> {
	if (!isHandledEvent(event.type)) {
		return { handled: false };
	}

	switch (event.type) {
		case "invoice.paid": {
			const invoice = event.data.object as unknown as Record<string, unknown>;
			const subscriptionId = extractSubscriptionId(invoice);
			if (!subscriptionId) return { handled: false };
			await handleInvoicePaid(db, subscriptionId);
			return { handled: true };
		}

		case "invoice.payment_failed": {
			const invoice = event.data.object as unknown as Record<string, unknown>;
			const subscriptionId = extractSubscriptionId(invoice);
			if (!subscriptionId) return { handled: false };
			// On payment failure, we don't immediately revoke access.
			// Stripe will retry. If the subscription is eventually cancelled,
			// the customer.subscription.deleted event will handle it.
			return { handled: true };
		}

		case "customer.subscription.updated": {
			const subscription = event.data.object as Stripe.Subscription;
			await handleSubscriptionUpdated(db, subscription);
			return { handled: true };
		}

		case "customer.subscription.deleted": {
			const subscription = event.data.object as Stripe.Subscription;
			await handleSubscriptionDeleted(db, subscription);
			return { handled: true };
		}
	}
}

async function handleInvoicePaid(
	db: AppDb,
	subscriptionId: string,
): Promise<void> {
	const stripe = getStripe();
	const subscription = await stripe.subscriptions.retrieve(subscriptionId);
	const familyId = subscription.metadata.familyId;

	if (!familyId) return;

	const paidUntil = getPaidUntil(subscription);
	await db
		.update(families)
		.set({ paidUntil, subscriptionId })
		.where(eq(families.id, Number(familyId)));
}

async function handleSubscriptionUpdated(
	db: AppDb,
	subscription: Stripe.Subscription,
): Promise<void> {
	const familyId = subscription.metadata.familyId;
	if (!familyId) return;

	const paidUntil = getPaidUntil(subscription);

	if (subscription.status === "active" || subscription.status === "trialing") {
		await db
			.update(families)
			.set({ paidUntil, subscriptionId: subscription.id })
			.where(eq(families.id, Number(familyId)));
	} else if (
		subscription.status === "past_due" ||
		subscription.status === "unpaid"
	) {
		// Keep the subscription ID so we can track it, but don't extend paidUntil
		await db
			.update(families)
			.set({ subscriptionId: subscription.id })
			.where(eq(families.id, Number(familyId)));
	}
}

async function handleSubscriptionDeleted(
	db: AppDb,
	subscription: Stripe.Subscription,
): Promise<void> {
	const familyId = subscription.metadata.familyId;
	if (!familyId) return;

	// Remove the subscription ID so the family falls back to trial/expired status.
	// Keep paidUntil so they retain access until the end of the paid period.
	await db
		.update(families)
		.set({ subscriptionId: null })
		.where(eq(families.id, Number(familyId)));
}
