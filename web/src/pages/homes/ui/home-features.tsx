import { CalendarIcon, FileTextIcon, SquareCheckIcon, TagIcon, WalletIcon } from 'lucide-react';

import { FeatureSection } from './feature-section';
import { CategoriesMock } from './mocks/categories-mock';
import { FundSourcesMock } from './mocks/fund-sources-mock';
import { PeriodsMock } from './mocks/periods-mock';
import { ReconcileMock } from './mocks/reconcile-mock';
import { ReportMock } from './mocks/report-mock';

const FEATURES = [
  {
    icon: CalendarIcon,
    title: 'Sổ theo kỳ',
    lead: 'Mỗi tháng là một kỳ. Chỉ một kỳ được mở tại một thời điểm; kỳ đã đối soát được khóa để tra cứu.',
    bullets: [
      'Mở kỳ mới với ngày bắt đầu, kết thúc; số dư đầu kỳ lấy từ số dư các nguồn quỹ',
      'Mỗi kỳ có trạng thái rõ: Đang mở, Đã đóng · chờ đối soát, Đã đối soát',
      'Số dư cuối kỳ này là số dư đầu kỳ của kỳ sau',
    ],
    mock: <PeriodsMock />,
  },
  {
    icon: WalletIcon,
    title: 'Nhiều nguồn quỹ',
    lead: 'Tài khoản ngân hàng và tiền mặt cùng nằm trong một sổ. Mỗi bút toán thuộc về một nguồn quỹ.',
    bullets: [
      'Xem số dư đầu kỳ, biến động và số dư cuối kỳ của từng nguồn quỹ',
      'Mở trang chi tiết nguồn quỹ để xem và lọc bút toán',
      'Tạo mã VietQR để nhận tiền vào tài khoản ngân hàng',
    ],
    mock: <FundSourcesMock />,
  },
  {
    icon: TagIcon,
    title: 'Danh mục và thẻ',
    lead: 'Gắn danh mục hoặc thẻ cho từng bút toán để biết tiền đến từ đâu, chi vào việc gì.',
    bullets: [
      'Danh mục hai cấp: mỗi danh mục có các thẻ (danh mục con)',
      'Lọc bút toán theo danh mục để xem nhanh một khoản thu, chi',
      'Thêm, sửa danh mục và thẻ ngay trong trang Danh mục',
    ],
    mock: <CategoriesMock />,
  },
  {
    icon: SquareCheckIcon,
    title: 'Đối soát từng nguồn quỹ',
    lead: 'Đóng kỳ để chốt số dư hệ thống, rồi nhập số dư thực tế theo sao kê cho từng nguồn quỹ.',
    bullets: [
      'Chỉ xác nhận khớp khi số dư thực tế bằng số dư hệ thống',
      'Lệch bao nhiêu hiện ngay để kiểm tra lại bút toán',
      'Cần sửa thì mở lại kỳ kèm lý do; hoàn tất đối soát khi mọi nguồn quỹ khớp',
    ],
    mock: <ReconcileMock />,
  },
  {
    icon: FileTextIcon,
    title: 'Báo cáo kỳ',
    lead: 'Khi mọi nguồn quỹ đã khớp, kỳ được đánh dấu Đã đối soát và có báo cáo được chốt cố định.',
    bullets: [
      'Số dư đầu kỳ, thu vào, chi ra, cuối kỳ của cả sổ và từng nguồn quỹ',
      'Thu chi và tỷ trọng theo danh mục, chi tiết đến từng thẻ',
      'Kèm người đối soát và thời gian đối soát từng nguồn quỹ',
    ],
    mock: <ReportMock />,
  },
];

export function HomeFeatures() {
  return (
    <section className="border-y">
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-4 md:px-6 md:pt-20">
        <h2 className="text-2xl font-bold tracking-tight md:text-4xl">Ứng dụng làm gì?</h2>
        <p className="text-muted-foreground mt-4 max-w-3xl md:text-lg">
          Một cuốn sổ cái theo kỳ, mỗi kỳ gồm các bút toán Nợ / Có trên nhiều nguồn quỹ. Cuối kỳ,
          bạn chốt sổ và đối soát trước khi báo cáo.
        </p>
        <div className="mt-4 divide-y">
          {FEATURES.map(({ title, ...feature }, index) => (
            <FeatureSection
              key={title}
              title={title}
              index={index}
              count={FEATURES.length}
              {...feature}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
