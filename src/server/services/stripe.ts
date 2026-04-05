import Stripe from "stripe";

export function getStripe(): Stripe {
	const key = process.env.STRIPE_SECRET_KEY;
	if (!key) {
		throw new Error("STRIPE_SECRET_KEY is not set");
	}
	return new Stripe(key, {
		apiVersion: "2025-04-30.basil" as Stripe.LatestApiVersion,
	});
}

export function getStripeWebhookSecret(): string {
	const secret = process.env.STRIPE_WEBHOOK_SECRET;
	if (!secret) {
		throw new Error("STRIPE_WEBHOOK_SECRET is not set");
	}
	return secret;
}

export function getSubscriptionPriceId(): string {
	const priceId = process.env.STRIPE_SUBSCRIPTION_PRICE_ID;
	if (!priceId) {
		throw new Error("STRIPE_SUBSCRIPTION_PRICE_ID is not set");
	}
	return priceId;
}

export function getPaidUntil(subscription: Stripe.Subscription): Date {
	const firstItem = subscription.items.data[0];
	return new Date(firstItem.current_period_end * 1000);
}
