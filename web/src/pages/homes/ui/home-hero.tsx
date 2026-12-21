import { ArrowRightIcon, UserIcon } from 'lucide-react';

import { Badge } from '@/shared/ui/shadcn/badge';

import { LedgerLinkButton } from './ledger-link-button';
import { PeriodPreviewCard } from './period-preview-card';

type HomeHeroProps = {
  /** `null` when signed out. */
  userName: string | null;
};

export function HomeHero({ userName }: HomeHeroProps) {
  const isSignedIn = userName !== null;

  return (
    <section className="bg-muted/40">
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-8 md:px-6 md:py-20 lg:grid-cols-[1fr_minmax(0,36rem)] lg:gap-12">
        <div className="flex flex-col items-start">
          <Badge className="bg-primary/10 text-primary h-7 px-3 text-sm font-semibold">
            Sổ cái cho kế toán quỹ
          </Badge>
          <h1 className="mt-4 text-3xl leading-tight font-bold tracking-tight md:mt-6 md:text-6xl md:leading-[1.1]">
            Ghi sổ theo kỳ. <br className="hidden md:block" />
            Đối soát từng nguồn quỹ. <br className="hidden md:block" />
            Báo cáo chính xác.
          </h1>
          <p className="text-muted-foreground mt-4 max-w-2xl text-base md:mt-6 md:text-xl">
            Sổ cái giúp kế toán ghi thu chi, chốt sổ cuối tháng và đối chiếu số dư với sao kê ngân
            hàng và tiền mặt trong một nơi.
          </p>
          <LedgerLinkButton className="mt-6 h-12 w-full px-6 text-base md:mt-8 md:h-14 md:w-auto">
            {isSignedIn ? <ArrowRightIcon aria-hidden="true" /> : <UserIcon aria-hidden="true" />}
            {isSignedIn ? 'Vào sổ cái' : 'Đăng nhập'}
          </LedgerLinkButton>
          <p className="text-muted-foreground mt-6 hidden text-sm md:block">
            {isSignedIn
              ? `Bạn đang đăng nhập là ${userName}. Vào sổ cái để xem các kỳ.`
              : 'Đăng nhập để ghi sổ, đối soát và xem báo cáo.'}
          </p>
        </div>
        <PeriodPreviewCard />
      </div>
    </section>
  );
}
