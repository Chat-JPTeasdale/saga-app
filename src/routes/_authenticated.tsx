import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getSession } from "~/server/functions/auth";

export const Route = createFileRoute("/_authenticated")({
	beforeLoad: async () => {
		const { user } = await getSession();
		if (!user) {
			throw redirect({ to: "/" });
		}
		return { user };
	},
	component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
	return <Outlet />;
}
