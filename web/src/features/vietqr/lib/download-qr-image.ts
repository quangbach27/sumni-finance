const WIDTH = 800;
const PADDING = 80;
const QR_SIZE = WIDTH - PADDING * 2;
const LINE_HEIGHT_RATIO = 1.6;
const SCALE = 2;
const GAP_BELOW_QR = 40;
const PADDING_BOTTOM = 40;

export type QrImageLine = { text: string; size: number; weight?: number; color?: string };

type DownloadQrImageInput = {
  svg: SVGSVGElement;
  lines: QrImageLine[];
  fileName: string;
};

const lineHeight = (line: QrImageLine) => line.size * LINE_HEIGHT_RATIO;

/** Keep only letters, digits, spaces and `. _ -`, and make sure the name ends with .png. */
const toPngFileName = (name: string) => {
  const base = name
    .replace(/\.png$/i, '')
    .replace(/[^\p{L}\p{N} ._-]+/gu, '-')
    .trim();
  return `${base || 'qr'}.png`;
};

/**
 * A standalone SVG image has no stylesheet, so class-based, currentColor and
 * CSS-variable colors must be resolved and inlined on every node.
 */
const inlineComputedStyles = (source: SVGSVGElement, clone: SVGSVGElement) => {
  const cloneNodes = clone.querySelectorAll<SVGElement>('*');
  source.querySelectorAll('*').forEach((node, index) => {
    const target = cloneNodes[index];
    if (!target) return;
    const { fill, stroke } = getComputedStyle(node);
    target.style.fill = fill;
    target.style.stroke = stroke;
  });
};

const toImage = async (svg: SVGSVGElement) => {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('width', String(QR_SIZE * SCALE));
  clone.setAttribute('height', String(QR_SIZE * SCALE));
  inlineComputedStyles(svg, clone);

  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    new XMLSerializer().serializeToString(clone),
  )}`;
  await image.decode();
  return image;
};

/** Truncate with an ellipsis instead of squeezing the text horizontally. */
const fitText = (context: CanvasRenderingContext2D, text: string, maxWidth: number) => {
  if (context.measureText(text).width <= maxWidth) return text;
  let result = text;
  while (result.length > 1 && context.measureText(`${result}…`).width > maxWidth) {
    result = result.slice(0, -1);
  }
  return `${result}…`;
};

export async function downloadQrImage({ svg, lines, fileName }: DownloadQrImageInput) {
  // Web fonts must be loaded, or canvas silently falls back to a system font.
  await document.fonts.ready;
  const image = await toImage(svg);

  const textHeight = lines.reduce((sum, line) => sum + lineHeight(line), 0);
  const height = PADDING + QR_SIZE + GAP_BELOW_QR + textHeight + PADDING_BOTTOM;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not supported');

  context.scale(SCALE, SCALE);
  context.fillStyle = '#fff';
  context.fillRect(0, 0, WIDTH, height);
  context.drawImage(image, PADDING, PADDING, QR_SIZE, QR_SIZE);

  const { fontFamily } = getComputedStyle(document.body);
  context.textAlign = 'center';
  context.textBaseline = 'top';

  let y = PADDING + QR_SIZE + GAP_BELOW_QR;
  for (const line of lines) {
    context.font = `${line.weight ?? 400} ${line.size}px ${fontFamily}`;
    context.fillStyle = line.color ?? '#171717';
    // Center the text inside its line box.
    context.fillText(
      fitText(context, line.text, QR_SIZE),
      WIDTH / 2,
      y + (lineHeight(line) - line.size) / 2,
    );
    y += lineHeight(line);
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not create the image');

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = toPngFileName(fileName);
  document.body.append(link);
  link.click();
  link.remove();
  // Revoke later: revoking right after click() can cancel the download in Safari/Firefox.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
