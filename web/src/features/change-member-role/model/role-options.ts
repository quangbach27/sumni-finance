import type { MemberRole } from '@/entities/identities';

export const ROLE_OPTIONS: { role: MemberRole; description: string; assignable: boolean }[] = [
  {
    role: 'office_admin',
    description: 'Mỗi tổ chức chỉ có một Quản trị, không thể nâng vai trò.',
    assignable: false,
  },
  {
    role: 'office_accountant',
    description: 'Ghi, sửa, hủy bút toán ở các nguồn quỹ được cấp.',
    assignable: true,
  },
  {
    role: 'office_viewer',
    description: 'Chỉ xem dữ liệu, không ghi hay sửa bút toán.',
    assignable: true,
  },
];
