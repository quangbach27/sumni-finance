import { CalendarClockIcon, LockIcon } from 'lucide-react';

import { formatDate } from '@/shared/lib/format-date';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/shadcn/alert';

// Bottom of the card on narrow layouts, below the header on wide ones.
const alertClassName =
  'order-last gap-x-3 rounded-none border-x-0 border-b-0 border-warning-border bg-warning-subtle px-5 py-3 text-warning-foreground has-[>svg]:gap-x-3 @2xl:order-0 @2xl:border-t-0 @2xl:border-b @2xl:px-6';

function formatDeadlineTitle(daysLeft: number) {
  if (daysLeft < 0) return `Đã quá hạn đóng kỳ ${-daysLeft} ngày`;
  if (daysLeft === 0) return 'Hôm nay là hạn đóng kỳ';
  return `Còn ${daysLeft} ngày đến hạn đóng kỳ`;
}

type PeriodAlertProps =
  { status: 'closed' } | { status: 'opened'; closeDate: Date; daysLeft: number };

export function PeriodAlert(props: PeriodAlertProps) {
  const isClosed = props.status === 'closed';
  const Icon = isClosed ? LockIcon : CalendarClockIcon;

  return (
    // "note" rather than the default "alert": this is standing information, not a live update.
    <Alert role="note" className={alertClassName}>
      <Icon aria-hidden="true" />
      {props.status === 'closed' ? (
        <AlertDescription className="text-current">
          <strong className="font-semibold">Không thể ghi thêm bút toán.</strong> Đối soát số dư hệ
          thống với thực tế của từng nguồn quỹ để hoàn tất kỳ
          <span className="@2xl:hidden">, hoặc mở lại kỳ nếu cần ghi thêm</span>.
        </AlertDescription>
      ) : (
        <>
          <AlertTitle className="font-semibold">{formatDeadlineTitle(props.daysLeft)}</AlertTitle>
          <AlertDescription className="text-current">
            Hạn đóng kỳ {formatDate(props.closeDate)}. Đóng kỳ để đối soát số dư từng nguồn quỹ và
            tạo báo cáo.
          </AlertDescription>
        </>
      )}
    </Alert>
  );
}
