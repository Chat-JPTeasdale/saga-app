import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { OtpDialog } from "~/components/blocks/otp-dialog";
import { CUSTOM_TIMELINE_EVENTS } from "~/lib/constants/mock-data";
import {
	confirmLoginAction,
	getSession,
	loginAction,
} from "~/server/functions/auth";

export const Route = createFileRoute("/")({
	beforeLoad: async () => {
		const { user } = await getSession();
		if (user) {
			throw redirect({ to: "/family" });
		}
	},
	component: LandingPage,
});

function LandingPage() {
	const [email, setEmail] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [selectedEventIdx, setSelectedEventIdx] = useState(0);
	const [pendingVerification, setPendingVerification] = useState(false);
	const navigate = useNavigate();

	const timelineEvents = CUSTOM_TIMELINE_EVENTS;
	const selectedEvent = timelineEvents[selectedEventIdx] ?? null;

	async function handleLogin(e: React.FormEvent) {
		e.preventDefault();
		setIsSubmitting(true);
		await loginAction({ data: { email } });
		setIsSubmitting(false);
		setPendingVerification(true);
	}

	async function handleConfirm(code: string) {
		const result = await confirmLoginAction({
			data: { email, code },
		});
		if (result.ok) {
			navigate({ to: "/family" });
		} else {
			throw new Error(result.error || "Verification failed");
		}
	}

	return (
		<main className="min-h-screen">
			{/* Hero Section */}
			<section className="container mx-auto px-4 py-12 md:py-20">
				<div className="grid items-center gap-12 md:grid-cols-2">
					<div className="text-left">
						<h1 className="font-display text-text-dark mb-6 text-4xl font-bold md:text-5xl lg:text-6xl">
							Your Family's Story,{" "}
							<span className="text-primary">Told Together</span>
						</h1>
						<p className="text-secondary mb-8 text-lg md:text-xl">
							Saga transcribes all your family stories, from how your
							grandparents met, to that time your dad <em>actually</em> caught a
							huge fish, really, believe him this time.
						</p>

						<form className="max-w-md" onSubmit={handleLogin}>
							<div className="mb-4">
								<label
									htmlFor="email"
									className="text-secondary mb-2 block text-sm font-medium"
								>
									Enter your email to get started
								</label>
								<div className="flex gap-2">
									<input
										type="email"
										id="email"
										name="email"
										value={email}
										onChange={(e) => setEmail(e.target.value)}
										placeholder="you@mail.com"
										className="border-border-secondary text-text-dark placeholder-text-light focus:border-primary focus:ring-primary flex-1 rounded-lg border bg-white px-4 py-3 focus:ring-2"
										required
									/>
									<button
										type="submit"
										className="bg-primary text-background hover:bg-primary-hover rounded-lg px-6 py-3 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50"
										disabled={isSubmitting}
									>
										{isSubmitting ? "Sending..." : "Get Started"}
									</button>
								</div>
								<p className="text-text-muted mt-2 text-sm">
									We'll send you a verification code
								</p>
							</div>
						</form>
					</div>

					{/* Timeline */}
					<div className="border-border-secondary bg-background-tertiary relative h-[500px] overflow-hidden rounded-2xl border md:h-[600px]">
						<div className="flex h-full">
							<div className="border-border flex-1 overflow-y-auto border-r">
								<div className="relative py-4">
									{timelineEvents.map((event, index) => (
										<button
											type="button"
											key={event.year}
											onClick={() => setSelectedEventIdx(index)}
											className={`group relative w-full px-6 py-3 text-left transition-colors duration-200 ${
												selectedEvent?.year === event.year
													? "bg-accent"
													: "hover:bg-accent"
											}`}
										>
											<div
												className={`bg-primary absolute top-1/2 left-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 transform rounded-full transition-transform duration-200 ${
													selectedEvent?.year === event.year
														? "scale-150"
														: "group-hover:scale-125"
												}`}
											/>
											<div className="flex flex-col items-start">
												<span className="text-primary text-xs font-medium tracking-wider uppercase">
													{event.year}
												</span>
												<h3 className="font-display text-text-dark text-base font-semibold">
													{event.title}
												</h3>
												<p className="text-secondary mt-1 text-sm">
													{event.description}
												</p>
											</div>
										</button>
									))}
								</div>
							</div>

							<div className="flex-2 overflow-y-auto p-6">
								{selectedEvent ? (
									<article className="max-w-2xl">
										<div className="mb-8 flex items-center gap-4">
											<div className="flex flex-col">
												<span className="text-primary text-xs font-medium tracking-wider uppercase">
													{selectedEvent.year}
												</span>
												<h2 className="font-display text-text-dark text-2xl font-semibold">
													{selectedEvent.title}
												</h2>
											</div>
										</div>
										<div className="prose prose-text-dark max-w-none">
											<p className="text-secondary text-lg leading-relaxed">
												{selectedEvent.fullStory}
											</p>
										</div>
									</article>
								) : (
									<div className="text-text-muted flex h-full items-center justify-center">
										<p className="text-lg">
											Select a memory to read the full story
										</p>
									</div>
								)}
							</div>
						</div>
					</div>
				</div>
			</section>

			{/* Features */}
			<section className="container mx-auto px-4 py-16">
				<div className="grid gap-8 md:grid-cols-3">
					{[
						{
							title: "Conversation-Driven",
							desc: "Simply chat with Saga about your family memories. Our AI helps guide the conversation and captures the essence of your stories.",
						},
						{
							title: "Beautiful Narratives",
							desc: "Watch as your family's conversations transform into beautifully crafted stories that can be shared and cherished for generations.",
						},
						{
							title: "Family Collaboration",
							desc: "Invite family members to contribute their perspectives, creating a rich tapestry of memories and experiences.",
						},
					].map((f) => (
						<div
							key={f.title}
							className="border-border rounded-xl border bg-white p-8 shadow-sm"
						>
							<h3 className="font-display text-text-dark mb-3 text-xl font-semibold">
								{f.title}
							</h3>
							<p className="text-secondary">{f.desc}</p>
						</div>
					))}
				</div>
			</section>

			{/* How It Works */}
			<section className="border-border bg-background-tertiary container mx-auto my-16 rounded-3xl border px-4 py-16">
				<h2 className="font-display text-text-dark mb-12 text-center text-3xl font-bold">
					How Saga Works
				</h2>
				<div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-4">
					{[
						{
							step: 1,
							title: "Start a Conversation",
							desc: "Saga will talk to you and ask about your family and their stories.",
						},
						{
							step: 2,
							title: "Invite Family Members",
							desc: "Every family member will have access, and will be able to add their own stories.",
						},
						{
							step: 3,
							title: "AI Processing",
							desc: "Saga transcribes your stories, summarizes them, and stores them in a beautiful format.",
						},
						{
							step: 4,
							title: "Share & Preserve",
							desc: "Share your stories with your family, and preserve them for generations to come.",
						},
					].map((item) => (
						<div key={item.step} className="text-center">
							<div className="border-border-secondary text-primary mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border bg-white font-bold">
								{item.step}
							</div>
							<h4 className="font-display text-text-dark mb-2 font-semibold">
								{item.title}
							</h4>
							<p className="text-secondary text-sm">{item.desc}</p>
						</div>
					))}
				</div>
			</section>

			{/* CTA */}
			<section className="container mx-auto px-4 py-20 text-center">
				<h2 className="font-display text-text-dark mb-6 text-3xl font-bold">
					Ready to Start Your Family's Story?
				</h2>
				<p className="text-secondary mx-auto mb-8 max-w-2xl text-xl">
					Join families around the world who are preserving their memories with
					Saga.
				</p>
			</section>

			<OtpDialog
				type="email"
				destination={email}
				open={pendingVerification}
				onClose={() => setPendingVerification(false)}
				onConfirm={handleConfirm}
			/>
		</main>
	);
}
