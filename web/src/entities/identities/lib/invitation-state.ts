import type { InvitationState } from '../models/invitation';

export const INVITATION_STATE_LABEL: Record<InvitationState, string> = {
  pending: 'Đang chờ',
  accepted: 'Đã chấp nhận',
  expired: 'Hết hạn',
  revoked: 'Đã thu hồi',
};
