// shared/api/error-message.ts
import { ApiError } from './api-error';

const SLUG_MESSAGES: Record<string, string> = {
  'fund-source-duplicate': 'Nguồn quỹ này đã tồn tại',
  'unlocked-period-exists': 'Đang có một kỳ chưa đóng',
  'category-name-taken': 'Tên này đã tồn tại',
  'period-not-open': 'Kỳ đã đóng, không thể thay đổi bút toán',
  'ledger-entry-already-voided': 'Bút toán này đã được hủy',
  'reversal-entry-cannot-be-voided': 'Không thể hủy bút toán đảo',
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
