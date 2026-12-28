export type MemberGroupType = 'campus' | 'department';

export type MemberGroup = {
  uuid: string;
  groupType: MemberGroupType;
  displayName: string;
  /** Active members only. */
  memberCount: number;
  /** Active and inactive members. */
  totalMemberCount: number;
};
