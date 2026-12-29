export type MemberGroup = {
  uuid: string;
  displayName: string;
  /** Active members only. */
  memberCount: number;
  /** Active and inactive members. */
  totalMemberCount: number;
};
