import type { LedgersComponents } from '@/shared/api';

import type { Member } from '../models/member';

type MemberDto = LedgersComponents['schemas']['MemberListItem'];

export function mapMember(dto: MemberDto): Member {
  return {
    uuid: dto.uuid,
    fullName: dto.full_name,
    nickname: dto.nickname,
    isActive: dto.active,
    group: {
      uuid: dto.member_group.uuid,
      groupType: dto.member_group.group_type,
      displayName: dto.member_group.display_name,
    },
  };
}
