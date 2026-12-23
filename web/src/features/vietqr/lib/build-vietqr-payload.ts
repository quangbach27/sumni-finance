import { toTransferNote } from './to-transfer-note';

type VietQrPayloadInput = {
  bankBin: number;
  accountNumber: string;
  amount?: number;
  note?: string;
};

/** EMVCo field: 2-digit id, 2-digit length, value. */
const field = (id: string, value: string) =>
  `${id}${String(value.length).padStart(2, '0')}${value}`;

/** CRC16/CCITT-FALSE, as required by EMVCo field 63. */
const crc16 = (input: string) => {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
};

export function buildVietQrPayload({ bankBin, accountNumber, amount, note }: VietQrPayloadInput) {
  const beneficiary = field('00', String(bankBin)) + field('01', accountNumber);
  const transferNote = toTransferNote(note ?? '');

  const body = [
    field('00', '01'),
    field('01', amount ? '12' : '11'), // dynamic when the amount is set
    field('38', field('00', 'A000000727') + field('01', beneficiary) + field('02', 'QRIBFTTA')),
    field('53', '704'), // VND
    amount ? field('54', String(amount)) : '',
    field('58', 'VN'),
    transferNote ? field('62', field('08', transferNote)) : '',
    '6304', // the CRC covers its own id and length
  ].join('');

  return body + crc16(body);
}
