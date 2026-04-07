import { createAPIFileRoute } from "@tanstack/start/api";
import { createDb } from "~/server/db";
import {
	constructStripeEvent,
	handleStripeWebhook,
} from "~/server/services/stripe-webhook";

function getDb() {
	const url = process.env.DATABASE_URL;
	if (!url) throw new Error("DATABASE_URL is not set");
	return createDb(url);
}

export const APIRoute = createAPIFileRoute("/api/stripe-webhook")({
	POST: async ({ request }) => {
		const signature = request.headers.get("stripe-signature");
		if (!signature) {
			return new Response(JSON.stringify({ error: "Missing signature" }), {
				status: 400,
				headers: { "Content-Type": "application/json" },
			});
		}

		const payload = await request.text();

		let event: Awaited<ReturnType<typeof constructStripeEvent>>;
		try {
			event = await constructStripeEvent(payload, signature);
		} catch (err) {
			const message =
				err instanceof Error
					? err.message
					: "Webhook signature verification failed";
			return new Response(JSON.stringify({ error: message }), {
				status: 400,
				headers: { "Content-Type": "application/json" },
			});
		}

		const db = getDb();
		try {
			const result = await handleStripeWebhook(db, event);
			return new Response(JSON.stringify({ received: true, ...result }), {
				status: 200,
				headers: { "Content-Type": "application/json" },
			});
		} catch (err) {
			const message =
				err instanceof Error ? err.message : "Webhook handler failed";
			return new Response(JSON.stringify({ error: message }), {
				status: 500,
				headers: { "Content-Type": "application/json" },
			});
		}
	},
});
