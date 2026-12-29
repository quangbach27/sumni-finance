import { useSuspenseQuery } from '@tanstack/react-query';

import { MemberName } from '@/entities/identities';
import { ledgerEntryQueries } from '@/entities/ledgers';
import { MemberLabel } from '@/entities/members';

import { formatDateTime } from '@/shared/lib/format-date';

import { DetailItem } from './entry-detail-fields';

type ReversalEntryFieldsProps = {
  reversalUuid: string;
  /** The voided original's description. */
  originalDescription: string;
  /** "TCB · 7316" */
  fundSourceLabel: string;
};

/** The reversal entry's fields, shown under its row in the void summary. Suspends while loading. */
export function ReversalEntryFields({
  reversalUuid,
  originalDescription,
  fundSourceLabel,
}: ReversalEntryFieldsProps) {
  const { data: reversal } = useSuspenseQuery(ledgerEntryQueries.detail(reversalUuid));

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 py-4 text-sm">
      {/* The API's own description is "Reversal of <uuid>". */}
      <DetailItem label="Nội dung" className="col-span-2">
        Đảo bút toán: {originalDescription}
      </DetailItem>
      <DetailItem label="Nguồn quỹ">{fundSourceLabel}</DetailItem>
      <DetailItem label="Danh mục">{reversal.category?.name ?? '—'}</DetailItem>
      {reversal.member && (
        <DetailItem label="Thành viên" className="col-span-2">
          <MemberLabel member={reversal.member} />
        </DetailItem>
      )}
      <DetailItem label="Người ghi">
        <MemberName userId={reversal.createdBy} />
      </DetailItem>
      <DetailItem label="Ghi lúc">{formatDateTime(reversal.createdAt)}</DetailItem>
    </dl>
  );
}
