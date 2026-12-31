import { BalanceSummary, type BalanceSummaryProps } from './balance-summary';
import { FundSourceSelect } from './fund-source-select';

type FundSourceBarProps = Omit<BalanceSummaryProps, 'className'> & {
  periodUuid: string;
  fundSourceUuid: string;
  onFundSourceChange: (fundSourceUuid: string) => void;
};

/**
 * The fund source being written to, next to what the draft does to its balance.
 * Side by side when the content area is wide enough, stacked otherwise; phones show the
 * balance in the page footer instead.
 */
export function FundSourceBar({
  periodUuid,
  fundSourceUuid,
  onFundSourceChange,
  ...balances
}: FundSourceBarProps) {
  return (
    <div className="bg-background flex flex-col rounded-xl border @6xl:flex-row @6xl:items-center">
      <div className="p-3 md:p-4 @6xl:w-1/4 @6xl:shrink-0">
        <FundSourceSelect
          periodUuid={periodUuid}
          value={fundSourceUuid}
          onChange={onFundSourceChange}
        />
      </div>
      <div className="bg-border hidden h-12 w-px shrink-0 @6xl:block" aria-hidden />
      <BalanceSummary
        className="hidden border-t px-6 py-4 md:grid @6xl:flex-1 @6xl:border-t-0"
        {...balances}
      />
    </div>
  );
}
