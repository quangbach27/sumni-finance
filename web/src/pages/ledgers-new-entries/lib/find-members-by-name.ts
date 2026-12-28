import type { QueryClient } from '@tanstack/react-query';

import { memberQueries, type MemberRef } from '@/entities/members';

const clean = (name: string | undefined) =>
  (name ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();

/**
 * The active member with each pasted name, in order. `null` when nobody has that name, or
 * when several do (names are not unique, so there is no telling which one is meant).
 */
export async function findMembersByName(
  queryClient: QueryClient,
  names: (string | undefined)[],
): Promise<(MemberRef | null)[]> {
  const cleaned = names.map(clean);

  const findOne = async (name: string): Promise<MemberRef | null> => {
    const page = await queryClient
      .fetchQuery(memberQueries.list({ active: true, search: name, page: 1, page_size: 100 }))
      .catch(() => null);
    const matches = page?.items.filter(
      ({ fullName }) => clean(fullName).toLowerCase() === name.toLowerCase(),
    );
    if (matches?.length !== 1) return null;

    const [{ uuid, fullName }] = matches;
    return { uuid, fullName };
  };

  const distinct = [...new Set(cleaned)].filter(Boolean);
  const found = new Map(
    await Promise.all(distinct.map(async (name) => [name, await findOne(name)] as const)),
  );

  return cleaned.map((name) => found.get(name) ?? null);
}
