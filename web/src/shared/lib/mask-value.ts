type MaskExceptLastOption = {
  /** How many trailing characters to reveal. Default: 4 */
  visibleChars?: number;
  /** Character used for the mask. Default: '•' */
  maskChar?: string;
  /** How many mask characters to show. Default: 4 */
  maskLength?: number;
  /** Placed between the mask and the visible characters. Default: ' ' */
  separator?: string;
};
export function maskExceptLast(
  value?: string | null,
  {
    visibleChars = 4,
    maskChar = '*',
    maskLength = 4,
    separator = ' ',
  }: MaskExceptLastOption = {},
): string {
  const normalized = value?.replace(/\s+/g, '');
  if (!normalized) return '';

  // Never reveal the whole value, even if visibleChars >= length
  const visible = Math.max(0, Math.min(Math.floor(visibleChars), normalized.length - 1));
  const mask = maskChar.repeat(Math.max(0, maskLength));

  return visible > 0 ? `${mask}${separator}${normalized.slice(-visible)}` : mask;
}
