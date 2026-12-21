import { useState } from 'react';

import type { AccessGrant } from '@/entities/access-grants';
import type { OrganizationMember } from '@/entities/identities';

import { normalizeText } from '@/shared/lib/normalize-text';

export type AccountantRow =
  | {
      kind: 'current';
      grant: AccessGrant;
      /** Null when the user is no longer an accountant of the organization. */
      member: OrganizationMember | null;
      revoked: boolean;
    }
  | { kind: 'new'; member: OrganizationMember };

type Input = {
  /** The fund source's current accountant grants. */
  grants: AccessGrant[];
  /** Every accountant of the organization. */
  accountants: OrganizationMember[];
  search: string;
};

/** Staged (unsaved) changes to the accountants of a fund source. */
export function useAccountantDraft({ grants, accountants, search }: Input) {
  const [added, setAdded] = useState<string[]>([]);
  const [revoked, setRevoked] = useState<ReadonlySet<string>>(new Set());

  const memberById = new Map(accountants.map((m) => [m.userId, m]));
  const grantedUserIds = new Set(grants.map((g) => g.userId));

  const rows: AccountantRow[] = [
    ...grants.map((grant) => ({
      kind: 'current' as const,
      grant,
      member: memberById.get(grant.userId) ?? null,
      revoked: revoked.has(grant.uuid),
    })),
    ...added.flatMap((userId) => {
      const member = memberById.get(userId);
      return member ? [{ kind: 'new' as const, member }] : [];
    }),
  ];

  const available = accountants.filter(
    (m) => !grantedUserIds.has(m.userId) && !added.includes(m.userId),
  );
  const query = normalizeText(search.trim());
  const suggestions = query
    ? available.filter(
        (m) =>
          normalizeText(m.displayName).includes(query) || normalizeText(m.email).includes(query),
      )
    : available;

  const toGrant = added.filter((userId) => memberById.has(userId));
  const toRevoke = grants.filter((g) => revoked.has(g.uuid)).map((g) => g.uuid);

  const toggleRevoked = (grantUuid: string, value: boolean) =>
    setRevoked((prev) => {
      const next = new Set(prev);
      if (value) next.add(grantUuid);
      else next.delete(grantUuid);
      return next;
    });

  return {
    rows,
    suggestions,
    /** True when no accountant is left to add, whatever the search. */
    hasNoneAvailable: available.length === 0,
    toGrant,
    toRevoke,
    changeCount: toGrant.length + toRevoke.length,
    countAfterSave: grants.length - toRevoke.length + toGrant.length,
    add: (userId: string) => setAdded((prev) => (prev.includes(userId) ? prev : [...prev, userId])),
    removeAdded: (userId: string) => setAdded((prev) => prev.filter((id) => id !== userId)),
    revoke: (grantUuid: string) => toggleRevoked(grantUuid, true),
    undoRevoke: (grantUuid: string) => toggleRevoked(grantUuid, false),
    reset: () => {
      setAdded([]);
      setRevoked(new Set());
    },
  };
}
