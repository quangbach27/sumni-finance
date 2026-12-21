import { Check } from 'lucide-react';

import { ManageMemberFundAccessButton } from '@/features/grant-fund-source-access';

import { type FundSource, FundSourceIcon, getFundSourceSubtitle } from '@/entities/fund-sources';

type MemberFundSourcesCellProps = {
  userId: string;
  role: string;
  /** Fund sources the member may write to (accountants only). */
  fundSources: FundSource[];
};

export function MemberFundSourcesCell({ userId, role, fundSources }: MemberFundSourcesCellProps) {
  if (role === 'office_admin') {
    return (
      <span className="text-muted-foreground flex items-center gap-2">
        <Check className="size-4" />
        Tất cả nguồn quỹ
      </span>
    );
  }

  if (role !== 'office_accountant') {
    return <span className="text-muted-foreground">Chỉ xem</span>;
  }

  const [first, ...rest] = fundSources;

  if (!first) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">Chưa có nguồn quỹ</span>
        <ManageMemberFundAccessButton userId={userId} variant="grant" />
      </div>
    );
  }

  const firstLabel = [first.name, getFundSourceSubtitle(first)].filter(Boolean).join(' · ');

  return (
    <div className="flex items-center gap-2">
      <span
        className="flex h-8 max-w-60 min-w-0 items-center gap-2 rounded-lg border px-3"
        title={firstLabel}
      >
        <FundSourceIcon type={first.type} className="size-auto border-0 bg-transparent" />
        <span className="truncate font-medium">{firstLabel}</span>
      </span>
      {rest.length > 0 && (
        <span
          className="bg-muted flex h-8 items-center rounded-lg px-2.5 text-sm font-semibold"
          title={rest.map((f) => f.name).join(', ')}
        >
          +{rest.length}
        </span>
      )}
      <ManageMemberFundAccessButton userId={userId} />
    </div>
  );
}
