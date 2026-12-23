import { useEffect } from 'react';

import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { type ErrorComponentProps, Link, useRouter } from '@tanstack/react-router';

import { ApiError } from '@/shared/model/api-error';
import { Button } from '@/shared/ui/shadcn/button';

function describeError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return {
        title: 'Không thể kết nối',
        description: 'Kiểm tra kết nối mạng và thử lại.',
      };
    }
    // The first 401 redirects to sign-in on its own, so this mostly shows when the API
    // still rejects the new session, which is then ended (shared/api notifyUnauthorized).
    if (error.status === 401) {
      return {
        title: 'Phiên đăng nhập không hợp lệ',
        description: 'Không thể xác thực tài khoản của bạn. Hãy đăng nhập lại.',
      };
    }
    if (error.status === 403) {
      return {
        title: 'Không có quyền truy cập',
        description: 'Bạn không có quyền xem nội dung này.',
      };
    }
    if (error.status === 404) {
      return {
        title: 'Không tìm thấy dữ liệu',
        description: error.message,
      };
    }
    if (error.status >= 500) {
      return {
        title: 'Máy chủ gặp sự cố',
        description: 'Vui lòng thử lại sau ít phút.',
      };
    }
    return { title: 'Đã xảy ra lỗi', description: error.message };
  }

  return {
    title: 'Đã xảy ra lỗi',
    description: 'Có lỗi không mong muốn. Vui lòng thử lại.',
  };
}

export function RouteErrorFallback({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const queryErrorResetBoundary = useQueryErrorResetBoundary();

  // Let TanStack Query refetch failed queries when the user retries
  useEffect(() => {
    queryErrorResetBoundary.reset();
  }, [queryErrorResetBoundary]);

  const { title, description } = describeError(error);
  const isUnauthorized = error instanceof ApiError && error.status === 401;

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="text-muted-foreground max-w-md text-sm">{description}</p>

      <div className="flex gap-2">
        <Button
          onClick={() => {
            // The auth provider only notices the ended session on a reload; the route
            // guard then opens sign-in.
            if (isUnauthorized) {
              window.location.reload();
              return;
            }
            reset();
            router.invalidate();
          }}
        >
          {isUnauthorized ? 'Đăng nhập lại' : 'Thử lại'}
        </Button>
        <Button variant="outline" nativeButton={false} render={<Link to="/">Về trang chủ</Link>} />
      </div>

      {import.meta.env.DEV && error instanceof Error && (
        <pre className="bg-muted mt-4 max-w-2xl overflow-auto rounded-md p-3 text-left text-xs">
          {error.stack}
        </pre>
      )}
    </div>
  );
}
