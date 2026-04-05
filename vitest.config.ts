import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		globals: true,
		environment: "node",
		include: ["src/**/*.{test,spec}.{ts,tsx}"],
		coverage: {
			provider: "v8",
			reporter: ["text", "json", "html"],
			include: ["src/**/*.{ts,tsx}"],
			exclude: [
				"src/**/*.{test,spec}.{ts,tsx}",
				"src/routeTree.gen.ts",
				"src/client.tsx",
				"src/ssr.tsx",
			],
		},
	},
	resolve: {
		alias: {
			"~": resolve(__dirname, "./src"),
		},
	},
});
