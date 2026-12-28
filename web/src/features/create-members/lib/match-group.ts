import type { MemberGroup } from '@/entities/members';

import { normalizeText } from '@/shared/lib/normalize-text';

import type { MemberRow } from '../model/schema';

const toKey = (name: string) => normalizeText(name).replace(/\s+/g, ' ').trim();

/** Finds the group a pasted name refers to, ignoring case and accents. */
export function matchGroup(
  name: string,
  groups: MemberGroup[],
): Pick<MemberRow, 'memberGroupUuid' | 'unmatchedGroup'> {
  if (!name) return { memberGroupUuid: '', unmatchedGroup: '' };

  const matches = groups.filter((group) => toKey(group.displayName) === toKey(name));

  // Group names are not unique, so an ambiguous one is left to the user.
  return matches.length === 1
    ? { memberGroupUuid: matches[0].uuid, unmatchedGroup: '' }
    : { memberGroupUuid: '', unmatchedGroup: name };
}
