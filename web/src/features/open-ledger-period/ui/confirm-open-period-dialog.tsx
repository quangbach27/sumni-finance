import { useSuspenseQuery } from '@tanstack/react-query';
import { ChevronDownIcon } from 'lucide-react';

import { fundSourceQueries } from '@/entities/fund-sources';

import { formatNumber } from '@/shared/lib/format-money';
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/shared/ui/shadcn/alert-dialog';
import { Badge } from '@/shared/ui/shadcn/badge';
import { Button } from '@/shared/ui/shadcn/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/ui/shadcn/collapsible';

import { countPeriodDays, formatPeriodRange } from '../lib/period-range';
import type { OpenLedgerPeriodSchema } from '../model/schema';

type ConfirmOpenPeriodDialogProps = {
  values: OpenLedgerPeriodSchema | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: (values: OpenLedgerPeriodSchema) => void;
  isPending?: boolean;
};

export function ConfirmOpenPeriodDialog({
  values,
  onOpenChange,
  onConfirm,
  isPending,
}: ConfirmOpenPeriodDialogProps) {
  const { data: fundSources } = useSuspenseQuery(fundSourceQueries.list());

  const selected = fundSources.filter((fundSource) =>
    values?.fundSourceUuids.includes(fundSource.uuid),
  );
  const openingBalance = selected.reduce((total, fundSource) => total + fundSource.balance, 0);

  return (
    <AlertDialog open={values !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
        {values && (
          <>
            <AlertDialogTitle className="text-xl">Mở kỳ {values.name}?</AlertDialogTitle>

            <div className="rounded-lg border px-3 py-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Thời gian</span>
                <Badge variant="secondary">
                  {countPeriodDays(values.openDate, values.closeDate)} ngày
                </Badge>
              </div>
              <p className="text-base font-bold">
                {formatPeriodRange(values.openDate, values.closeDate)}
              </p>
            </div>

            <Collapsible defaultOpen className="overflow-hidden rounded-lg border">
              <CollapsibleTrigger className="group text-muted-foreground focus-visible:ring-ring/50 flex w-full items-center justify-between gap-3 px-3 py-2.5 outline-none focus-visible:ring-3 focus-visible:ring-inset">
                Nguồn quỹ · {selected.length}
                <ChevronDownIcon className="size-4 transition-transform group-data-panel-open:rotate-180" />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <ul className="divide-y border-t">
                  {selected.map((fundSource) => (
                    <li key={fundSource.uuid} className="flex justify-between gap-3 px-3 py-2.5">
                      <span className="truncate font-semibold">{fundSource.name}</span>
                      <span className="shrink-0 tabular-nums">
                        {formatNumber(fundSource.balance)}
                      </span>
                    </li>
                  ))}
                </ul>
              </CollapsibleContent>
              <div className="bg-muted flex justify-between gap-3 border-t px-3 py-2.5">
                <span className="text-muted-foreground">Số dư đầu kỳ</span>
                <span className="font-bold tabular-nums">{formatNumber(openingBalance)}</span>
              </div>
            </Collapsible>

            <AlertDialogDescription>
              Bạn chỉ mở được kỳ khác sau khi đóng kỳ này.
            </AlertDialogDescription>

            <div className="grid grid-cols-2 gap-2">
              <AlertDialogClose
                render={<Button variant="outline" size="lg" disabled={isPending} />}
              >
                Xem lại
              </AlertDialogClose>
              <Button
                type="button"
                size="lg"
                disabled={isPending}
                onClick={() => onConfirm(values)}
              >
                Xác nhận mở kỳ
              </Button>
            </div>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
