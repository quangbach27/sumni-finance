import { useSuspenseQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';

import {
  type EntriesScope,
  LedgerEntriesList,
  LedgersEntriesTable,
} from '@/features/ledger-entries-list';

import { canCreateVietQr, type FundSource, fundSourceQueries } from '@/entities/fund-sources';

import { maskExceptLast } from '@/shared/lib/mask-value';
import { ContentLayout } from '@/shared/ui/layout/content-layout';

import { FundSourceBalanceCard } from './fund-source-balance-card';
import { FundSourceEntriesEmptyState } from './fund-source-entries-empty-state';
import { VietQrButton } from './vietqr-button';

const route = getRouteApi('/_app/fund-sources_/$uuid');

/** "Techcombank · •••• 7316 · Chủ sở hữu Bui Quang Bach", or "Tiền mặt · Chủ sở hữu …". */
const getDescription = ({ type, details }: FundSource) =>
  [
    type === 'bank' ? details.bankShortName : 'Tiền mặt',
    maskExceptLast(details.accountNumber, { maskChar: '•' }),
    `Chủ sở hữu ${details.ownerName}`,
  ]
    .filter(Boolean)
    .join(' · ');

export function FundSourceDetailPage() {
  const { uuid } = route.useParams();
  const { data: fundSource } = useSuspenseQuery(fundSourceQueries.detail(uuid));
  const scope: EntriesScope = { kind: 'fundSource', fundSourceUuid: uuid };

  return (
    <ContentLayout
      className="shrink-0 pb-0 md:pb-0"
      title={<span className="flex items-center gap-4">{fundSource.name}</span>}
      description={getDescription(fundSource)}
      additionalContent={canCreateVietQr(fundSource) && <VietQrButton fundSource={fundSource} />}
    >
      <FundSourceBalanceCard fundSource={fundSource} className="mt-6" />
      {/* One viewport tall: the page scrolls until the filter bar reaches the top, then the rows scroll. */}
      <div className="flex h-[100cqh] flex-col py-4 md:py-6">
        <LedgerEntriesList scope={scope} emptyState={<FundSourceEntriesEmptyState />}>
          <LedgersEntriesTable scope={scope} />
        </LedgerEntriesList>
      </div>
    </ContentLayout>
  );
}
