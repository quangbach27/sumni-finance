import type { MemberGroup } from './member-group';

export type Member = {
  uuid: string;
  fullName: string;
  nickname?: string;
  isActive: boolean;
  group: Pick<MemberGroup, 'uuid' | 'groupType' | 'displayName'>;
};

export type MemberPage = {
  items: Member[];
  pageInfo: { page: number; pageSize: number; totalCount: number };
};
