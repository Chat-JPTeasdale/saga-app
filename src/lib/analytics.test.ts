import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mock posthog-js before importing analytics
vi.mock("posthog-js", () => ({
	default: {
		init: vi.fn(),
		identify: vi.fn(),
		capture: vi.fn(),
		reset: vi.fn(),
	},
}));

describe("analytics", () => {
	beforeEach(() => {
		vi.resetModules();
		vi.clearAllMocks();
		const g = globalThis as unknown as Record<string, unknown>;
		delete g.__POSTHOG_API_KEY__;
	});

	afterEach(() => {
		const g = globalThis as unknown as Record<string, unknown>;
		delete g.__POSTHOG_API_KEY__;
		// Restore window if we set it
		if ("__window_backup__" in g) {
			Object.defineProperty(globalThis, "window", {
				value: g.__window_backup__,
				writable: true,
				configurable: true,
			});
			delete g.__window_backup__;
		}
	});

	function mockWindow(): void {
		const g = globalThis as unknown as Record<string, unknown>;
		g.__window_backup__ = (
			globalThis as unknown as Record<string, unknown>
		).window;
		Object.defineProperty(globalThis, "window", {
			value: {},
			writable: true,
			configurable: true,
		});
	}

	it("does not initialize without window (server environment)", async () => {
		const posthog = (await import("posthog-js")).default;
		const { initAnalytics } = await import("./analytics");
		initAnalytics();
		expect(posthog.init).not.toHaveBeenCalled();
	});

	it("does not initialize without API key (client environment)", async () => {
		mockWindow();
		const posthog = (await import("posthog-js")).default;
		const { initAnalytics } = await import("./analytics");
		initAnalytics();
		expect(posthog.init).not.toHaveBeenCalled();
	});

	it("initializes with API key present on globalThis", async () => {
		mockWindow();
		const g = globalThis as unknown as Record<string, unknown>;
		g.__POSTHOG_API_KEY__ = "phc_test123";

		const posthog = (await import("posthog-js")).default;
		const { initAnalytics } = await import("./analytics");
		initAnalytics();
		expect(posthog.init).toHaveBeenCalledWith(
			"phc_test123",
			expect.any(Object),
		);
	});

	it("trackEvent does nothing when not initialized", async () => {
		const posthog = (await import("posthog-js")).default;
		const { trackEvent } = await import("./analytics");
		trackEvent("test_event", { key: "value" });
		expect(posthog.capture).not.toHaveBeenCalled();
	});

	it("identifyUser does nothing when not initialized", async () => {
		const posthog = (await import("posthog-js")).default;
		const { identifyUser } = await import("./analytics");
		identifyUser("user_123", { email: "test@example.com" });
		expect(posthog.identify).not.toHaveBeenCalled();
	});

	it("resetAnalytics does nothing when not initialized", async () => {
		const posthog = (await import("posthog-js")).default;
		const { resetAnalytics } = await import("./analytics");
		resetAnalytics();
		expect(posthog.reset).not.toHaveBeenCalled();
	});
});
