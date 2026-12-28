import type { MemberGroup } from './member-group';

export type Member = {
  uuid: string;
  fullName: string;
  nickname?: string;
  isActive: boolean;
  group: Pick<MemberGroup, 'uuid' | 'groupType' | 'displayName'>;
};

/** Enough to show a member. */
export type MemberRef = Pick<Member, 'uuid' | 'fullName'>;

export type MemberPage = {
  items: Member[];
  pageInfo: { page: number; pageSize: number; totalCount: number };
};
