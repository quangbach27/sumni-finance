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
    <div className="border-primary bg-background flex flex-col overflow-hidden rounded-xl border-[1.5px] @6xl:flex-row">
      <FundSourceSelect
        periodUuid={periodUuid}
        value={fundSourceUuid}
        onChange={onFundSourceChange}
        className="bg-primary/10 p-4 md:px-6 @6xl:basis-[36%]"
      />
      <BalanceSummary
        className="hidden border-t px-6 py-4 md:grid @6xl:flex-1 @6xl:border-t-0 @6xl:border-l"
        {...balances}
      />
    </div>
  );
}
