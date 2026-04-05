import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	cancelSubscriptionAction,
	createSubscriptionCheckout,
} from "~/server/functions/family";

export const Route = createFileRoute("/_authenticated/family/subscription")({
	validateSearch: (search: Record<string, unknown>) => ({
		payment_intent: (search.payment_intent as string) || undefined,
	}),
	component: SubscriptionPage,
});

function SubscriptionPage() {
	const { family } = Route.useRouteContext();
	const { payment_intent } = Route.useSearch();
	const navigate = useNavigate();

	if (!family) return null;

	const daysRemaining = family.paidUntil
		? Math.max(
				0,
				Math.ceil(
					(new Date(family.paidUntil).getTime() - Date.now()) /
						(1000 * 60 * 60 * 24),
				),
			)
		: 0;

	const trialUsage =
		family.subscriptionStatus === "trial" ||
		family.subscriptionStatus === "trial-expired"
			? {
					used: family.transcripts.length,
					total: 5,
					percentage: (family.transcripts.length / 5) * 100,
				}
			: null;

	async function handleSubscribe() {
		const result = await createSubscriptionCheckout({
			data: { familyId: family.id, origin: window.location.origin },
		});
		if (result.url) {
			window.location.href = result.url;
		}
	}

	async function handleCancel() {
		if (confirm("Are you sure you want to cancel your subscription?")) {
			await cancelSubscriptionAction({
				data: { familyId: family.id },
			});
			navigate({ to: "/family/subscription", search: { t: Date.now() } });
		}
	}

	return (
		<div className="mx-auto max-w-4xl px-4 py-8 overflow-y-auto">
			<div className="mb-8">
				<h1 className="text-text-dark text-3xl font-bold">
					Subscription Status
				</h1>
				<p className="text-secondary mt-2">
					Manage your family's Saga subscription
				</p>
			</div>

			{/* Current Status Card */}
			<div className="dark:bg-background-secondary mb-8 rounded-lg bg-white p-6 shadow-lg">
				<h2 className="text-text-dark mb-4 text-xl font-semibold">
					Current Plan
				</h2>
				<div className="flex items-center justify-between">
					<div>
						<div className="flex items-center gap-3">
							<span className="text-text-dark text-2xl font-bold">
								{family.subscriptionStatus === "subscribed" ||
								family.subscriptionStatus === "will-expire"
									? "Premium Plan"
									: family.subscriptionStatus === "trial"
										? "Free Trial"
										: family.subscriptionStatus === "expired"
											? "Expired"
											: "Trial Expired"}
							</span>
							<span
								className={`rounded-full px-3 py-1 text-sm font-medium ${
									family.subscriptionStatus === "subscribed"
										? "bg-green-100 text-green-800"
										: family.subscriptionStatus === "trial"
											? "bg-blue-100 text-blue-800"
											: "bg-background-secondary text-text-muted"
								}`}
							>
								{family.subscriptionStatus === "subscribed"
									? "Active"
									: family.subscriptionStatus === "trial"
										? "Active"
										: "Inactive"}
							</span>
						</div>
						<p className="text-secondary mt-2">
							{family.subscriptionStatus === "subscribed"
								? "Unlimited story recordings for your family"
								: family.subscriptionStatus === "trial"
									? "Limited to 5 free story recordings"
									: "Reactivate to continue recording stories"}
						</p>
					</div>
					{family.subscriptionStatus !== "subscribed" && (
						<button
							type="button"
							onClick={handleSubscribe}
							className="bg-primary hover:bg-primary-hover rounded-lg px-6 py-3 font-semibold text-white transition-colors"
						>
							{family.subscriptionStatus === "trial"
								? "Upgrade to Premium"
								: "Reactivate Subscription"}
						</button>
					)}
				</div>

				{trialUsage && (
					<div className="mt-6 border-t pt-6">
						<div className="text-secondary flex items-center justify-between text-sm">
							<span>Trial Usage</span>
							<span>
								{trialUsage.used} of {trialUsage.total} stories used
							</span>
						</div>
						<div className="bg-background-secondary mt-2 h-2 w-full overflow-hidden rounded-full">
							<div
								className="bg-primary h-full transition-all duration-300"
								style={{
									width: `${trialUsage.percentage}%`,
								}}
							/>
						</div>
					</div>
				)}

				{(family.subscriptionStatus === "subscribed" ||
					family.subscriptionStatus === "will-expire") &&
					family.paidUntil && (
						<div className="mt-6 grid gap-4 border-t pt-6 md:grid-cols-2">
							<div>
								<p className="text-secondary text-sm">
									{family.subscriptionStatus === "subscribed"
										? "Next billing date"
										: "Subscription end date"}
								</p>
								<p className="text-text-dark mt-1 font-semibold">
									{new Date(family.paidUntil).toLocaleDateString("en-US", {
										year: "numeric",
										month: "long",
										day: "numeric",
									})}
								</p>
							</div>
							<div>
								<p className="text-secondary text-sm">Days remaining</p>
								<p className="text-text-dark mt-1 font-semibold">
									{daysRemaining} days
								</p>
							</div>
						</div>
					)}
			</div>

			{/* Usage Statistics */}
			<div className="dark:bg-background-secondary rounded-lg bg-white p-6 shadow-lg">
				<h2 className="text-text-dark mb-4 text-xl font-semibold">
					Usage Statistics
				</h2>
				<div className="grid gap-6 md:grid-cols-3">
					<div>
						<p className="text-secondary text-sm">Total Transcripts</p>
						<p className="text-text-dark mt-1 text-3xl font-bold">
							{family.transcripts.length}
						</p>
					</div>
					<div>
						<p className="text-secondary text-sm">Family Members</p>
						<p className="text-text-dark mt-1 text-3xl font-bold">
							{family.users.length}
						</p>
					</div>
					<div>
						<p className="text-secondary text-sm">Member Since</p>
						<p className="text-text-dark mt-1 text-lg font-semibold">
							{new Date(family.createdAt).toLocaleDateString("en-US", {
								year: "numeric",
								month: "long",
							})}
						</p>
					</div>
				</div>
			</div>

			{/* Actions */}
			<div className="mt-8 flex justify-between">
				<Link to="/family" className="text-secondary hover:text-text-dark">
					&larr; Back to Family Page
				</Link>
				{family.subscriptionStatus === "subscribed" &&
					family.subscriptionId && (
						<button
							type="button"
							className="text-secondary hover:text-text-dark text-sm"
							onClick={handleCancel}
						>
							Cancel Subscription
						</button>
					)}
			</div>
		</div>
	);
}
