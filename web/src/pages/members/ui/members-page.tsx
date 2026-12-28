import { CreateMembersButton } from '@/features/create-members';

import { ContentLayout } from '@/shared/ui/layout/content-layout';

export function MembersPage() {
  return (
    <ContentLayout
      title="Thành viên"
      description="Gắn thành viên vào bút toán để biết ai phụ trách từng khoản thu chi."
      additionalActions={<CreateMembersButton />}
    >
      {null}
    </ContentLayout>
  );
}
