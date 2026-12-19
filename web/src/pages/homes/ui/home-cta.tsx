import { LedgerLinkButton } from './ledger-link-button';

type HomeCtaProps = {
  isSignedIn: boolean;
};

export function HomeCta({ isSignedIn }: HomeCtaProps) {
  return (
    <section className="bg-muted/40">
      <div className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
        <div className="bg-primary text-primary-foreground flex flex-col gap-6 rounded-2xl p-6 md:flex-row md:items-center md:justify-between md:p-12">
          <div>
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
              Sẵn sàng ghi sổ tháng này?
            </h2>
            <p className="text-primary-foreground/80 mt-2">
              {isSignedIn
                ? 'Vào sổ cái để tiếp tục với kỳ đang mở.'
                : 'Đăng nhập để bắt đầu ghi sổ.'}
            </p>
          </div>
          <LedgerLinkButton
            variant="outline"
            className="text-primary hover:text-primary h-12 border-transparent px-6 text-base font-semibold"
          >
            {isSignedIn ? 'Vào sổ cái' : 'Đăng nhập'}
          </LedgerLinkButton>
        </div>
      </div>
    </section>
  );
}
