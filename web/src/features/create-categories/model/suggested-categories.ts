import type { CategoryRow, CreateCategoriesSchema } from './schema';

export const suggestedCategoryRows: CategoryRow[] = [
  {
    name: 'Hiệp Thông',
    description: 'Dùng để ghi nhận các khoản hiệp thông',
    tags: ['1/10', 'Cảm tạ', 'Đặc biệt', 'Chủ nhật'],
  },
  {
    name: 'Hóa Đơn',
    description:
      'Dùng để quản lý các khoản hóa đơn như tiền điện, tiền thuê nhà và các chi phí định kỳ khác, giúp theo dõi và thanh toán đúng hạn.',
    tags: ['Hóa đơn điện', 'Hóa đơn thuê nhà'],
  },
  {
    name: 'Văn Phòng',
    description: 'Dùng để quản lý các khoản thu chi của văn phòng như trang trí, love lunch, ...',
    tags: [],
  },
];

export const suggestedCategoriesValues: CreateCategoriesSchema = { rows: suggestedCategoryRows };
