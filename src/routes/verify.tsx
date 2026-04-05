import { createFileRoute, Link } from "@tanstack/react-router";
import { verifyMagicLogin } from "~/server/functions/auth";

export const Route = createFileRoute("/verify")({
	validateSearch: (search: Record<string, unknown>) => ({
		token: (search.token as string) || "",
	}),
	loaderDeps: ({ search }) => ({ token: search.token }),
	loader: async ({ deps }) => {
		if (!deps.token) {
			return { error: "No token provided" };
		}
		const result = await verifyMagicLogin({
			data: { token: deps.token },
		});
		if (result.ok) {
			return { success: true };
		}
		return { error: result.error || "Verification failed" };
	},
	component: VerifyPage,
});

function VerifyPage() {
	const data = Route.useLoaderData();
	const isSuccess = !data.error && data.success;
	const isError = !!data.error;

	return (
		<main className="bg-background min-h-screen">
			<div className="container mx-auto px-4 py-12 md:py-20">
				<div className="mx-auto max-w-2xl">
					<div className="border-border dark:bg-background-secondary rounded-xl border bg-white p-8 text-center shadow-sm">
						{isSuccess ? (
							<div className="mb-6">
								<h1 className="font-display text-text-dark mb-4 text-4xl font-bold md:text-5xl">
									Email Verified Successfully!
								</h1>
								<p className="text-secondary mb-8 text-lg">
									Your email has been verified and you are now logged in.
									Welcome to your family's story.
								</p>
								<Link
									to="/welcome"
									className="bg-primary text-background hover:bg-primary-hover rounded-lg px-6 py-3 font-semibold transition-colors"
								>
									Get Started
								</Link>
							</div>
						) : isError ? (
							<div className="mb-6">
								<h1 className="font-display text-text-dark mb-4 text-4xl font-bold md:text-5xl">
									Verification Failed
								</h1>
								<p className="text-secondary mb-8 text-lg">{data.error}</p>
								<Link
									to="/"
									className="border-primary text-primary hover:bg-primary hover:text-background rounded-lg border-2 bg-transparent px-6 py-3 font-semibold transition-colors"
								>
									Back to Home
								</Link>
							</div>
						) : (
							<div className="mb-6">
								<h1 className="font-display text-text-dark mb-4 text-4xl font-bold">
									Verifying...
								</h1>
								<p className="text-secondary text-lg">
									Please wait while we verify your email.
								</p>
							</div>
						)}
					</div>
				</div>
			</div>
		</main>
	);
}
