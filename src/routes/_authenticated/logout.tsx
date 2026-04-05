import { createFileRoute, redirect } from "@tanstack/react-router";
import { logoutAction } from "~/server/functions/auth";

export const Route = createFileRoute("/_authenticated/logout")({
	beforeLoad: async () => {
		await logoutAction();
		throw redirect({ to: "/" });
	},
	component: () => null,
});
