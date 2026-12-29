// shared/api/error-message.ts
import { ApiError } from './api-error';

const SLUG_MESSAGES: Record<string, string> = {
  'fund-source-duplicate': 'Nguồn quỹ này đã tồn tại',
  'unlocked-period-exists': 'Đang có một kỳ chưa đóng',
  'category-name-taken': 'Tên này đã tồn tại',
  'period-not-open': 'Kỳ không ở trạng thái mở',
  'period-not-closed': 'Kỳ không ở trạng thái đóng',
  'period-locked': 'Kỳ đã đối soát xong, không thể thay đổi',
  'invalid-statement-reconciliation': 'Không thể đối soát nguồn quỹ này',
  'statements-not-reconciled': 'Vẫn còn nguồn quỹ chưa khớp',
  'ledger-entry-already-voided': 'Bút toán này đã được hủy',
  'reversal-entry-cannot-be-voided': 'Không thể hủy bút toán đảo',
  'email-required': 'Vui lòng nhập email',
  'email-invalid': 'Email không hợp lệ',
  'invitation-rejected': 'Không thể mời email này (có thể đã là thành viên hoặc đã được mời)',
  'invitation-not-found': 'Không tìm thấy lời mời',
  'invitation-not-pending': 'Lời mời không còn ở trạng thái chờ',
  'member-not-found': 'Không tìm thấy thành viên',
  'member-inactive': 'Thành viên đã ngừng hoạt động',
  'members-required': 'Vui lòng nhập ít nhất một thành viên',
  'invalid-members': 'Thông tin thành viên chưa hợp lệ',
  'member-group-not-found': 'Không tìm thấy nhóm thành viên',
  'invalid-member-group': 'Thông tin nhóm chưa hợp lệ',
  'invalid-member-groups': 'Thông tin nhóm chưa hợp lệ',
  'member-is-admin': 'Không thể đổi vai trò của Quản trị',
  'role-not-assignable': 'Mỗi tổ chức chỉ có một Quản trị',
};

function getBaseMessage(error: ApiError): string {
  if (error.isNetwork) return 'Mất kết nối, vui lòng kiểm tra mạng và thử lại';
  if (SLUG_MESSAGES[error.slug]) return SLUG_MESSAGES[error.slug];
  if (error.isValidation) return 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại';
  if (error.isForbidden) return 'Bạn không có quyền thực hiện thao tác này';
  if (error.isServerError) return 'Hệ thống đang gặp sự cố, vui lòng thử lại sau';
  return 'Đã có lỗi xảy ra';
}

export function getErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Đã có lỗi xảy ra';

  const base = getBaseMessage(error);

  // De-duplicate and drop empty messages
  const lines = [...new Set(error.details.map((d) => d.message?.trim()).filter(Boolean))];

  if (lines.length === 0) return base;

  return [base, ...lines.map((line) => `- ${line}`)].join('\n');
}
