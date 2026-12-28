import { cn } from 'cn';
import type { ReactNode } from 'react';

import { MemberName } from '@/entities/identities';
import type { LedgerEntry } from '@/entities/ledgers';
import { MemberLabel } from '@/entities/members';

import { formatDate, formatDateTime } from '@/shared/lib/format-date';

import { TagChip } from './tag-chip';

type EntryDetailFieldsProps = {
  entry: LedgerEntry;
  /** "TCB · 7316" */
  fundSourceLabel: string;
  /** Overrides `entry.description`, e.g. for a reversal, whose own is "Reversal of <uuid>". */
  description?: string;
};

/** The entry's fields as a label / value grid. */
export function EntryDetailFields({ entry, fundSourceLabel, description }: EntryDetailFieldsProps) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-3">
      <DetailItem label="Nội dung" className="sm:col-span-3">
        {description ?? entry.description}
      </DetailItem>
      <DetailItem label="Nguồn quỹ">{fundSourceLabel}</DetailItem>
      <DetailItem label="Danh mục">{entry.category?.name ?? '—'}</DetailItem>
      <DetailItem label="Thẻ">
        {entry.tag ? <TagChip name={entry.tag.name} className="text-sm leading-6" /> : '—'}
      </DetailItem>
      <DetailItem label="Thành viên">
        {entry.member ? <MemberLabel member={entry.member} /> : '—'}
      </DetailItem>
      <DetailItem label="Ngày phát sinh">{formatDate(entry.occurredAt)}</DetailItem>
      <DetailItem label="Người ghi">
        <MemberName userId={entry.createdBy} />
      </DetailItem>
      <DetailItem label="Ghi lúc">{formatDateTime(entry.createdAt)}</DetailItem>
    </dl>
  );
}

export function DetailItem({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium break-words">{children}</dd>
    </div>
  );
}
