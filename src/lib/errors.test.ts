import { describe, expect, it } from "vitest";
import { errorString, errorWrap } from "./errors";

describe("errorString", () => {
	it("extracts message from Error instance", () => {
		expect(errorString(new Error("test error"))).toBe("test error");
	});

	it("extracts message from object with message property", () => {
		expect(errorString({ message: "obj error" })).toBe("obj error");
	});

	it("returns string errors directly", () => {
		expect(errorString("string error")).toBe("string error");
	});

	it("returns default message for unknown types", () => {
		expect(errorString(42)).toBe("An error occurred");
		expect(errorString(null)).toBe("An error occurred");
		expect(errorString(undefined)).toBe("An error occurred");
	});
});

describe("errorWrap", () => {
	it("wraps an error with a message", () => {
		expect(errorWrap(new Error("inner"), "outer")).toBe("outer: inner");
	});

	it("wraps a string error", () => {
		expect(errorWrap("inner", "outer")).toBe("outer: inner");
	});
});
