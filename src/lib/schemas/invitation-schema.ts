import { z } from "zod";

export const InvitationSchema = z.object({
	email: z.string().email("Invalid email address"),
	name: z.string(),
	existingCharacterId: z.string().uuid("Invalid member ID").optional(),
});

export const InvitationRequestSchema = z.object({
	invitations: z.array(InvitationSchema),
});

export type Invitation = z.infer<typeof InvitationSchema>;
export type InvitationRequest = z.infer<typeof InvitationRequestSchema>;
