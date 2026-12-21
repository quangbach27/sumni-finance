import { lazy, Suspense } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import { ReconcilePanel } from '@/features/reconcile-ledger-period';

import { ledgerQueries } from '@/entities/ledgers';

import { Card } from '@/shared/ui/shadcn/card';
import { Steps, StepsContent, StepsList, StepsTrigger } from '@/shared/ui/steps';

import { ClosePeriodButton } from './close-period-button';
import { ReopenPeriodButton } from './reopen-period-button';

const LedgerPeriodPreview = lazy(() =>
  import('./ledger-period-preview').then((m) => ({
    default: m.LedgerPeriodPreview,
  })),
);

type Props = {
  periodUuid: string;
};
export function PeriodSteps({ periodUuid }: Props) {
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));

  let progresStep: number;
  if (period.status === 'opened') {
    progresStep = 1;
  } else if (period.status === 'closed') {
    progresStep = 2;
  } else {
    progresStep = 3;
  }

  return (
    // Steps reads its initial values once, so a status change needs a fresh one.
    <Steps key={period.status} initialProgressStep={progresStep} initialCurrentStep={progresStep}>
      <Card className="gap-0 py-0">
        <div className="flex flex-col justify-between gap-2 border-b px-5 py-4 md:flex-row md:items-center md:px-6">
          <StepsList>
            <StepsTrigger step={1} title="Ghi bút toán" />
            <StepsTrigger step={2} title="Đối soát" />
            <StepsTrigger step={3} title="Báo cáo" />
          </StepsList>
          {period.status === 'opened' && <ClosePeriodButton periodUuid={periodUuid} />}
          {period.status === 'closed' && <ReopenPeriodButton periodUuid={periodUuid} />}
        </div>

        <StepsContent step={1}>
          <Suspense fallback={null}>
            <LedgerPeriodPreview periodUuid={periodUuid} />
          </Suspense>
        </StepsContent>

        <StepsContent step={2}>
          <ReconcilePanel periodUuid={periodUuid} />
        </StepsContent>
        <StepsContent step={3}>
          <div className="px-5 py-4 md:px-6">Heel0p</div>
        </StepsContent>
      </Card>
    </Steps>
  );
}
