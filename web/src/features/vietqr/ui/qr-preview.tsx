import { Landmark } from 'lucide-react';
import type { Ref } from 'react';
import { encode } from 'uqr';

import { formatVnd } from '@/shared/lib/format-money';

type QrPreviewProps = {
  ref?: Ref<SVGSVGElement>;
  /** Absent while the input is invalid. */
  payload?: string;
  ownerName: string;
  bankShortName?: string;
  accountNumber: string;
  amount?: number;
  note?: string;
};

function QrCode({ ref, payload }: { ref?: Ref<SVGSVGElement>; payload: string }) {
  // Error correction H keeps the code readable behind the center badge.
  const { data, size } = encode(payload, { ecc: 'H', border: 0 });
  const path = data
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');

  const badgeSize = size * 0.18;
  const badgeOffset = (size - badgeSize) / 2;
  const iconSize = badgeSize * 0.65;
  const iconOffset = (size - iconSize) / 2;

  return (
    // Always dark on white, also in dark mode, so scanners can read it.
    <div className="mb-3 w-full max-w-64 rounded-xl border bg-white p-5">
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${size} ${size}`}
        className="block h-auto w-full"
        role="img"
        aria-label="Mã VietQR"
      >
        <path d={path} fill="#171717" shapeRendering="crispEdges" />
        <rect
          data-qr-badge
          x={badgeOffset}
          y={badgeOffset}
          width={badgeSize}
          height={badgeSize}
          rx={badgeSize * 0.2}
          className="fill-primary"
        />
        <Landmark x={iconOffset} y={iconOffset} width={iconSize} height={iconSize} color="#fff" />
      </svg>
    </div>
  );
}

export function QrPreview({
  ref,
  payload,
  ownerName,
  bankShortName,
  accountNumber,
  amount,
  note,
}: QrPreviewProps) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl border p-5 text-center">
      {payload ? (
        <QrCode ref={ref} payload={payload} />
      ) : (
        <div className="text-muted-foreground mb-3 flex aspect-square w-full max-w-64 items-center justify-center rounded-xl border border-dashed p-5">
          Vui lòng sửa lỗi để tạo mã QR
        </div>
      )}

      <span className="text-foreground font-semibold uppercase">{ownerName}</span>
      <span className="text-muted-foreground">
        Ngân hàng {bankShortName} · {accountNumber}
      </span>
      {amount ? (
        <span className="text-primary mt-1 text-2xl font-bold tabular-nums">
          {formatVnd(amount)}
        </span>
      ) : null}
      {note && <span className="text-muted-foreground break-all">{note}</span>}
    </div>
  );
}
