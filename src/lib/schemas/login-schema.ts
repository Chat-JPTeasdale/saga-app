import { z } from "zod";

export const LoginRequestSchema = z.object({
	email: z.string().email("Invalid email address"),
});

export const LoginVerifyRequestSchema = z.object({
	email: z.string().email("Invalid email address"),
	code: z.string().length(6, "Code must be 6 characters"),
	familyToken: z.string().optional(),
	name: z.string().optional(),
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export type LoginVerifyRequest = z.infer<typeof LoginVerifyRequestSchema>;
