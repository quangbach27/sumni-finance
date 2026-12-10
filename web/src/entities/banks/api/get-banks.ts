import type { Bank } from '../models/bank';

const BASE_URL = 'https://api.vietqr.io' as const;

type BanksResponse = {
  code: string;
  desc: string;
  data: Bank[];
};

export async function getBanks(signal?: AbortSignal): Promise<Bank[]> {
  const res = await fetch(`${BASE_URL}/v3/banks`, { signal });
  if (!res.ok) {
    throw new Error(`get-banks failed: HTTP ${res.status}`);
  }

  const body = (await res.json()) as BanksResponse;
  if (body.code !== '00') {
    throw new Error(`get-banks failed: ${body.code} - ${body.desc}`);
  }

  return body.data;
}
