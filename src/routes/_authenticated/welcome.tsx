import {
	createFileRoute,
	Link,
	redirect,
	useNavigate,
} from "@tanstack/react-router";
import { useState } from "react";
import {
	createFamilyAction,
	getActiveFamilyData,
} from "~/server/functions/family";

export const Route = createFileRoute("/_authenticated/welcome")({
	beforeLoad: async () => {
		const data = await getActiveFamilyData();
		if (data.family) {
			throw redirect({ to: "/family" });
		}
		return { user: data.user };
	},
	component: WelcomePage,
});

function WelcomePage() {
	const [firstName, setFirstName] = useState("");
	const [familyName, setFamilyName] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const navigate = useNavigate();

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setIsSubmitting(true);
		const result = await createFamilyAction({
			data: { familyName, firstName },
		});
		if (result.ok) {
			navigate({ to: "/family" });
		}
		setIsSubmitting(false);
	}

	return (
		<main className="min-h-screen">
			<div className="container mx-auto px-4 py-12 md:py-20">
				<div className="mx-auto max-w-2xl text-center">
					<h1 className="font-display mb-6 text-4xl font-bold text-text-dark md:text-5xl lg:text-6xl">
						Welcome to <span className="text-primary">Saga</span>
					</h1>
					<p className="mb-12 text-lg text-secondary md:text-xl">
						Let's begin your family's story. Tell us a little about yourself and
						your family.
					</p>

					<form
						onSubmit={handleSubmit}
						className="mx-auto max-w-md rounded-xl border border-border bg-white dark:bg-background-secondary p-8 shadow-sm mb-6"
					>
						<h2 className="font-display text-xl font-semibold text-text-dark mb-4">
							Quick Start
						</h2>
						<p className="text-sm text-text-muted mb-6">
							Create your family and invite members later
						</p>

						<div className="mb-6">
							<label
								htmlFor="firstName"
								className="mb-2 block text-left text-sm font-medium text-secondary"
							>
								Your Name
							</label>
							<input
								type="text"
								id="firstName"
								value={firstName}
								onChange={(e) => setFirstName(e.target.value)}
								placeholder="Enter your name"
								className="w-full rounded-lg border border-border-secondary px-4 py-3 text-text-dark placeholder-text-light focus:border-primary focus:ring-2 focus:ring-primary"
								required
							/>
						</div>

						<div className="mb-8">
							<label
								htmlFor="familyName"
								className="mb-2 block text-left text-sm font-medium text-secondary"
							>
								Your Family Name
							</label>
							<input
								type="text"
								id="familyName"
								value={familyName}
								onChange={(e) => setFamilyName(e.target.value)}
								placeholder="Enter your family name"
								className="w-full rounded-lg border border-border-secondary px-4 py-3 text-text-dark placeholder-text-light focus:border-primary focus:ring-2 focus:ring-primary"
								required
							/>
						</div>

						<button
							type="submit"
							className="w-full rounded-lg bg-primary px-6 py-3 font-semibold text-background transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
							disabled={isSubmitting}
						>
							{isSubmitting
								? "Creating Your Family..."
								: "Start Your Family's Story"}
						</button>
					</form>

					<div className="mx-auto max-w-md rounded-xl border border-border bg-background-tertiary p-8 shadow-sm">
						<h2 className="font-display text-xl font-semibold text-text-dark mb-4">
							Create & Invite
						</h2>
						<p className="text-sm text-text-muted mb-6">
							Set up your family and invite members right away
						</p>
						<Link
							to="/new"
							className="block w-full rounded-lg border-2 border-primary bg-transparent px-6 py-3 font-semibold text-primary transition-colors hover:bg-primary hover:text-background text-center"
						>
							Create Family & Send Invitations
						</Link>
					</div>
				</div>
			</div>
		</main>
	);
}
