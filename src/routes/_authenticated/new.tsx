import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { createFamilyWithInvitations } from "~/server/functions/family";

export const Route = createFileRoute("/_authenticated/new")({
	component: NewFamilyPage,
});

function NewFamilyPage() {
	const [familyName, setFamilyName] = useState("");
	const [invitations, setInvitations] = useState([{ name: "", email: "" }]);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState("");
	const navigate = useNavigate();

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (!familyName.trim()) {
			setError("Please provide a family name");
			return;
		}
		setIsSubmitting(true);
		setError("");

		const validInvitations = invitations.filter(
			(inv) => inv.name.trim() && inv.email.trim(),
		);

		const result = await createFamilyWithInvitations({
			data: {
				familyName,
				invitations: validInvitations,
				origin: window.location.origin,
			},
		});

		if (result.ok) {
			navigate({ to: "/family" });
		} else {
			setError(result.error || "Failed to create family");
		}
		setIsSubmitting(false);
	}

	return (
		<main className="min-h-screen">
			<div className="container mx-auto px-4 py-12 md:py-20">
				<div className="mx-auto max-w-2xl">
					<div className="mb-8 text-center">
						<h1 className="font-display text-text-dark mb-4 text-4xl font-bold md:text-5xl">
							Create Your <span className="text-primary">Family</span>
						</h1>
						<p className="text-secondary text-lg md:text-xl">
							Start your family's story by giving it a name and inviting your
							loved ones to join.
						</p>
					</div>

					<form
						onSubmit={handleSubmit}
						className="border-border dark:bg-background-secondary rounded-xl border bg-white p-8 shadow-sm"
					>
						<div className="mb-8">
							<label
								htmlFor="familyName"
								className="text-secondary mb-2 block text-sm font-medium"
							>
								Family Name *
							</label>
							<input
								type="text"
								id="familyName"
								value={familyName}
								onChange={(e) => setFamilyName(e.target.value)}
								placeholder="Enter your family name"
								className="border-border-secondary text-text-dark placeholder-text-light focus:border-primary focus:ring-primary w-full rounded-lg border bg-white px-4 py-3 focus:ring-2"
								required
							/>
						</div>

						<div className="mb-8">
							<div className="mb-4 flex items-center justify-between">
								<h3 className="font-display text-text-dark text-lg font-medium">
									Invite Family Members
								</h3>
								<button
									type="button"
									onClick={() =>
										setInvitations([...invitations, { name: "", email: "" }])
									}
									className="bg-primary text-background hover:bg-primary-hover rounded-lg px-4 py-2 text-sm font-medium transition-colors"
								>
									+ Add Person
								</button>
							</div>

							<div className="space-y-4">
								{invitations.map((invitation, index) => (
									<div
										key={`invitation-${index}`}
										className="border-border bg-background-tertiary rounded-lg border p-4"
									>
										<div className="flex flex-row items-end gap-4">
											<div className="flex-1">
												<label
													htmlFor={`name-${index}`}
													className="text-secondary mb-1 block text-sm font-medium"
												>
													Name
												</label>
												<input
													type="text"
													id={`name-${index}`}
													value={invitation.name}
													onChange={(e) => {
														const next = [...invitations];
														next[index].name = e.target.value;
														setInvitations(next);
													}}
													placeholder="Enter their name"
													className="border-border-secondary text-text-dark w-full rounded-lg border bg-white px-3 py-2"
												/>
											</div>
											<div className="flex-1">
												<label
													htmlFor={`email-${index}`}
													className="text-secondary mb-1 block text-sm font-medium"
												>
													Email
												</label>
												<input
													type="email"
													id={`email-${index}`}
													value={invitation.email}
													onChange={(e) => {
														const next = [...invitations];
														next[index].email = e.target.value;
														setInvitations(next);
													}}
													placeholder="person@mail.com"
													className="border-border-secondary text-text-dark w-full rounded-lg border bg-white px-3 py-2"
												/>
											</div>
											{invitations.length > 1 && (
												<button
													type="button"
													onClick={() =>
														setInvitations(
															invitations.filter((_, i) => i !== index),
														)
													}
													className="text-red-600 hover:text-red-800 p-2"
												>
													X
												</button>
											)}
										</div>
									</div>
								))}
							</div>
						</div>

						{error && (
							<div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4">
								<p className="text-sm text-red-800">{error}</p>
							</div>
						)}

						<div className="flex justify-end">
							<button
								type="submit"
								className="bg-primary text-background hover:bg-primary-hover rounded-lg px-8 py-3 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50"
								disabled={isSubmitting || !familyName.trim()}
							>
								{isSubmitting
									? "Creating Family..."
									: "Create Family & Send Invitations"}
							</button>
						</div>
					</form>
				</div>
			</div>
		</main>
	);
}
