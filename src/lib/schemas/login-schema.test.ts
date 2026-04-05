import { describe, expect, it } from "vitest";
import { LoginRequestSchema, LoginVerifyRequestSchema } from "./login-schema";

describe("LoginRequestSchema", () => {
	it("accepts valid email", () => {
		const result = LoginRequestSchema.safeParse({
			email: "test@example.com",
		});
		expect(result.success).toBe(true);
	});

	it("rejects invalid email", () => {
		const result = LoginRequestSchema.safeParse({ email: "not-an-email" });
		expect(result.success).toBe(false);
	});

	it("rejects missing email", () => {
		const result = LoginRequestSchema.safeParse({});
		expect(result.success).toBe(false);
	});
});

describe("LoginVerifyRequestSchema", () => {
	it("accepts valid verification data", () => {
		const result = LoginVerifyRequestSchema.safeParse({
			email: "test@example.com",
			code: "123456",
		});
		expect(result.success).toBe(true);
	});

	it("rejects code with wrong length", () => {
		const result = LoginVerifyRequestSchema.safeParse({
			email: "test@example.com",
			code: "123",
		});
		expect(result.success).toBe(false);
	});

	it("accepts optional familyToken and name", () => {
		const result = LoginVerifyRequestSchema.safeParse({
			email: "test@example.com",
			code: "123456",
			familyToken: "abc-123",
			name: "John",
		});
		expect(result.success).toBe(true);
	});
});
