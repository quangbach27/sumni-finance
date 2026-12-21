import { Link, useRouter } from '@tanstack/react-router';
import { ArrowLeft, Home } from 'lucide-react';

import { Button } from '../shadcn/button';

export function RouteNotFound() {
  const router = useRouter();

  return (
    <main className="flex min-h-svh flex-col items-center justify-center px-6 py-16 text-center">
      {/* Decorative: the heading below carries the meaning for screen readers */}
      <p
        aria-hidden="true"
        className="text-primary/15 text-[clamp(7rem,30vw,13rem)] leading-none font-semibold tracking-tighter tabular-nums select-none"
      >
        404
      </p>

      <h1 className="-mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
        Không tìm thấy trang
      </h1>

      <p className="text-muted-foreground mt-3 max-w-sm text-base text-pretty">
        Đường dẫn có thể đã được đổi hoặc không còn tồn tại. Hãy kiểm tra lại địa chỉ, hoặc quay về
        trang chủ.
      </p>

      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row">
        <Button variant="outline" onClick={() => router.history.back()}>
          <ArrowLeft />
          Quay lại
        </Button>
        <Button render={<Link to="/" />} nativeButton={false}>
          <Home />
          Về trang chủ
        </Button>
      </div>
    </main>
  );
}
