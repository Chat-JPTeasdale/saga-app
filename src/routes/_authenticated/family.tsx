import {
	createFileRoute,
	Link,
	Outlet,
	redirect,
} from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import { Dialog } from "~/components/ui/dialog";
import { getActiveFamilyData } from "~/server/functions/family";

export const Route = createFileRoute("/_authenticated/family")({
	loader: async () => {
		const data = await getActiveFamilyData();
		if (!data.family) {
			throw redirect({ to: "/welcome" });
		}
		return data;
	},
	component: FamilyLayout,
});

function FamilyLayout() {
	const { family, user } = Route.useLoaderData();
	const [isMenuOpen, setIsMenuOpen] = useState(false);

	if (!family) return null;

	return (
		<div className="flex h-screen w-full flex-col">
			<header className="border-border dark:bg-background-secondary w-full border-b-2 bg-white p-4">
				<div className="flex items-center justify-between">
					<h1 className="font-display text-text-dark text-2xl font-semibold">
						The Saga of {family.name}
					</h1>
					<Button onClick={() => setIsMenuOpen(true)} variant="outline">
						Menu
						<svg
							xmlns="http://www.w3.org/2000/svg"
							fill="none"
							viewBox="0 0 24 24"
							strokeWidth="1.5"
							stroke="currentColor"
							className="w-6 min-w-6"
						>
							<path
								strokeLinecap="round"
								strokeLinejoin="round"
								d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
							/>
						</svg>
					</Button>
				</div>
			</header>
			<Outlet />

			<Dialog open={isMenuOpen} onClose={() => setIsMenuOpen(false)}>
				<nav className="flex max-w-screen w-md flex-col gap-4">
					<NavLink
						to="/family"
						icon={
							<path
								strokeLinecap="round"
								strokeLinejoin="round"
								d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25"
							/>
						}
						title="Read your story"
						description="Saga will organize and clean up your stories."
						onClick={() => setIsMenuOpen(false)}
					/>
					<NavLink
						to="/family/storyteller"
						icon={
							<path
								strokeLinecap="round"
								strokeLinejoin="round"
								d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z"
							/>
						}
						title="Record a new story"
						description="Just tap the button and start telling your story."
						onClick={() => setIsMenuOpen(false)}
					/>
					<NavLink
						to="/family/members"
						icon={
							<path
								strokeLinecap="round"
								strokeLinejoin="round"
								d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
							/>
						}
						title="Family Members"
						description="Invite family members and edit character information."
						onClick={() => setIsMenuOpen(false)}
					/>
					<NavLink
						to="/family/transcripts"
						icon={
							<path
								strokeLinecap="round"
								strokeLinejoin="round"
								d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
							/>
						}
						title="Transcripts"
						description="View the unedited transcripts of your stories."
						onClick={() => setIsMenuOpen(false)}
					/>
					<NavLink
						to="/family/subscription"
						icon={
							<path
								strokeLinecap="round"
								strokeLinejoin="round"
								d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"
							/>
						}
						title="Subscription"
						description="Manage the subscription for this family."
						onClick={() => setIsMenuOpen(false)}
					/>
					<NavLink
						to="/switch"
						icon={
							<path
								strokeLinecap="round"
								strokeLinejoin="round"
								d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5"
							/>
						}
						title="Create or Switch Family"
						description="Preserve stories from all of your families."
						onClick={() => setIsMenuOpen(false)}
					/>
					<NavLink
						to="/logout"
						icon={
							<path
								strokeLinecap="round"
								strokeLinejoin="round"
								d="M8.25 9V5.25A2.25 2.25 0 0 1 10.5 3h6a2.25 2.25 0 0 1 2.25 2.25v13.5A2.25 2.25 0 0 1 16.5 21h-6a2.25 2.25 0 0 1-2.25-2.25V15m-3 0-3-3m0 0 3-3m-3 3H15"
							/>
						}
						title="Log out"
						onClick={() => setIsMenuOpen(false)}
					/>
				</nav>
			</Dialog>
		</div>
	);
}

function NavLink({
	to,
	icon,
	title,
	description,
	onClick,
}: {
	to: string;
	icon: React.ReactNode;
	title: string;
	description?: string;
	onClick: () => void;
}) {
	return (
		<Link
			to={to}
			onClick={onClick}
			className="border-border hover:bg-background-secondary hover:border-primary flex w-full items-center gap-2 rounded-md border p-3 transition-colors"
		>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				fill="none"
				viewBox="0 0 24 24"
				strokeWidth="1.5"
				stroke="currentColor"
				className="text-primary w-6 min-w-6"
			>
				{icon}
			</svg>
			<div>
				<div className="text-text-dark font-medium">{title}</div>
				{description && (
					<div className="text-text-muted text-xs">{description}</div>
				)}
			</div>
		</Link>
	);
}
