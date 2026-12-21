import type { MemberRole } from '../models/organization-member';

export const MEMBER_ROLE_LABEL: Record<MemberRole, string> = {
  office_admin: 'Quản trị',
  office_accountant: 'Kế toán',
  office_viewer: 'Người xem',
};

export const isMemberRole = (role: string): role is MemberRole => role in MEMBER_ROLE_LABEL;
