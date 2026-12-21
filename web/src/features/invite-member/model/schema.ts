import { z } from 'zod';

export const MEMBER_ROLES = ['office_admin', 'office_accountant', 'office_viewer'] as const;

export const inviteMemberSchema = z.object({
  email: z.string().trim().min(1, 'Vui lòng nhập email').pipe(z.email('Email không hợp lệ')),
  role: z.enum(MEMBER_ROLES),
});

export type InviteMemberSchema = z.infer<typeof inviteMemberSchema>;
