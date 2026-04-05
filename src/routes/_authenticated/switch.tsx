import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { getUserFamilies, switchFamilyAction } from "~/server/functions/family";

export const Route = createFileRoute("/_authenticated/switch")({
	loader: () => getUserFamilies(),
	component: SwitchFamilyPage,
});

function SwitchFamilyPage() {
	const { families, activeFamilyId } = Route.useLoaderData();
	const navigate = useNavigate();

	async function handleSwitch(familyId: number) {
		const result = await switchFamilyAction({ data: { familyId } });
		if (result.ok) {
			navigate({ to: "/family" });
		}
	}

	return (
		<div className="min-h-screen bg-background">
			<div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
				<div className="mb-8">
					<h1 className="font-display text-4xl font-bold text-text-dark">
						Your Families
					</h1>
					<p className="mt-2 text-lg text-secondary">
						Select a family to view or create a new one
					</p>
				</div>

				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{families.map((family) => (
						<button
							key={family.id}
							type="button"
							onClick={() => handleSwitch(family.id)}
							className={`relative w-full rounded-lg border bg-white p-6 text-left shadow-sm transition-all hover:shadow-md dark:bg-background-secondary ${
								family.id === activeFamilyId
									? "border-primary ring-2 ring-primary ring-offset-2"
									: "border-border hover:border-primary/50"
							}`}
						>
							{family.id === activeFamilyId && (
								<div className="absolute right-2 top-2">
									<span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
										Active
									</span>
								</div>
							)}
							<div className="pr-16">
								<h3 className="font-display text-xl font-semibold text-text-dark">
									{family.name}
								</h3>
								<p className="mt-1 text-sm text-secondary">
									Created{" "}
									{new Date(family.createdAt).toLocaleDateString("en-US", {
										month: "short",
										day: "numeric",
										year: "numeric",
									})}
								</p>
							</div>
							<div className="mt-4 flex items-center text-primary">
								<span className="text-sm font-medium">
									{family.id === activeFamilyId
										? "Currently viewing"
										: "Switch to this family"}
								</span>
							</div>
						</button>
					))}

					<Link
						to="/new"
						className="group flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-white p-6 text-center shadow-sm transition-all hover:border-primary hover:shadow-md dark:bg-background-secondary"
					>
						<div className="rounded-full bg-primary/10 p-3">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								fill="none"
								viewBox="0 0 24 24"
								strokeWidth="2"
								stroke="currentColor"
								className="h-6 w-6 text-primary"
							>
								<path
									strokeLinecap="round"
									strokeLinejoin="round"
									d="M12 4.5v15m7.5-7.5h-15"
								/>
							</svg>
						</div>
						<h3 className="mt-4 font-display text-lg font-semibold text-text-dark">
							Add New Family
						</h3>
						<p className="mt-1 text-sm text-secondary">
							Create a new family saga
						</p>
					</Link>
				</div>

				{families.length === 0 && (
					<div className="mt-12 text-center">
						<h3 className="mt-4 font-display text-2xl font-semibold text-text-dark">
							No families yet
						</h3>
						<p className="mt-2 text-lg text-secondary">
							Get started by creating your first family saga
						</p>
						<div className="mt-6">
							<Link
								to="/new"
								className="inline-flex items-center rounded-lg bg-primary px-6 py-3 text-base font-medium text-white shadow-sm transition-all hover:bg-primary-hover"
							>
								Create Your First Family
							</Link>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
