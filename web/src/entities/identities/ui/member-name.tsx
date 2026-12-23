import { useQuery } from '@tanstack/react-query';

import { queries } from '../api/organizations.queries';

/** "user_01MA…2MGVA": short enough to read, both ends kept to tell users apart. */
const shortenUserId = (userId: string) =>
  userId.length > 16 ? `${userId.slice(0, 9)}…${userId.slice(-5)}` : userId;

/** The member's name. Falls back to the short user id while loading or when the user is not a member. */
export function MemberName({ userId }: { userId: string }) {
  const { data: member } = useQuery(queries.member(userId));

  return (
    <span title={member?.email ?? userId}>{member?.displayName ?? shortenUserId(userId)}</span>
  );
}
