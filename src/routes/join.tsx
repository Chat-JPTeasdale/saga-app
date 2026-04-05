import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { OtpDialog } from "~/components/blocks/otp-dialog";
import { confirmLoginAction, loginAction } from "~/server/functions/auth";
import { getJoinFamilyData } from "~/server/functions/family";

export const Route = createFileRoute("/join")({
	validateSearch: (search: Record<string, unknown>) => ({
		token: (search.token as string) || "",
	}),
	loaderDeps: ({ search }) => ({ token: search.token }),
	loader: async ({ deps }) => {
		if (!deps.token) {
			return { error: "No token provided" as const };
		}
		const result = await getJoinFamilyData({
			data: { token: deps.token },
		});
		return result;
	},
	component: JoinPage,
});

function JoinPage() {
	const data = Route.useLoaderData();
	const navigate = useNavigate();
	const [email, setEmail] = useState("");
	const [name, setName] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [pendingVerification, setPendingVerification] = useState(false);

	if ("redirect" in data && data.redirect) {
		navigate({ to: data.redirect });
		return null;
	}

	if ("error" in data) {
		return (
			<main className="bg-background min-h-screen">
				<div className="container mx-auto px-4 py-12 md:py-20">
					<div className="mx-auto max-w-2xl">
						<div className="border-border dark:bg-background-secondary rounded-xl border bg-white p-8 shadow-sm text-center">
							<h1 className="font-display text-text-dark mb-4 text-4xl font-bold">
								Unable to Join Family
							</h1>
							<p className="text-secondary mb-8 text-lg">{data.error}</p>
							<div className="flex flex-col justify-center gap-4 sm:flex-row">
								<Link
									to="/"
									className="border-primary text-primary hover:bg-primary hover:text-background rounded-lg border-2 bg-transparent px-6 py-3 font-semibold transition-colors"
								>
									Back to Home
								</Link>
							</div>
						</div>
					</div>
				</div>
			</main>
		);
	}

	const family = "family" in data ? data.family : null;

	async function handleLogin(e: React.FormEvent) {
		e.preventDefault();
		setIsSubmitting(true);
		await loginAction({ data: { email } });
		setIsSubmitting(false);
		setPendingVerification(true);
	}

	async function handleConfirm(code: string) {
		const result = await confirmLoginAction({
			data: {
				email,
				code,
				familyToken: family?.token,
				name,
			},
		});
		if (result.ok) {
			navigate({ to: "/family" });
		} else {
			throw new Error(result.error || "Verification failed");
		}
	}

	return (
		<main className="bg-background min-h-screen">
			<div className="container mx-auto px-4 py-12 md:py-20">
				<div className="mx-auto max-w-2xl">
					<div className="border-border dark:bg-background-secondary rounded-xl border bg-white p-8 shadow-sm">
						{family && (
							<div className="text-center">
								<h1 className="font-display text-text-dark mb-4 text-3xl font-bold md:text-4xl">
									Join {family.name}
								</h1>
								<p className="text-secondary text-lg mb-6">
									You've been invited to join the {family.name} family story on
									Saga.
								</p>

								<form onSubmit={handleLogin} className="mx-auto max-w-md">
									<div className="mb-4 space-y-4">
										<div>
											<label
												htmlFor="name"
												className="text-secondary mb-2 block text-left text-sm font-medium"
											>
												Your Name
											</label>
											<input
												type="text"
												id="name"
												value={name}
												onChange={(e) => setName(e.target.value)}
												placeholder="Enter your name"
												className="border-border-secondary text-text-dark w-full rounded-lg border bg-white px-4 py-3"
												required
											/>
										</div>
										<div>
											<label
												htmlFor="email"
												className="text-secondary mb-2 block text-left text-sm font-medium"
											>
												Email Address
											</label>
											<input
												type="email"
												id="email"
												value={email}
												onChange={(e) => setEmail(e.target.value)}
												placeholder="you@mail.com"
												className="border-border-secondary text-text-dark w-full rounded-lg border bg-white px-4 py-3"
												required
											/>
										</div>
									</div>
									<button
										type="submit"
										className="bg-primary text-background hover:bg-primary-hover w-full rounded-lg px-6 py-3 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50"
										disabled={isSubmitting}
									>
										{isSubmitting ? "Sending verification code..." : "Continue"}
									</button>
								</form>
							</div>
						)}
					</div>
				</div>
			</div>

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
