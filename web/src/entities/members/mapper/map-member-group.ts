import type { LedgersComponents } from '@/shared/api';

import type { MemberGroup } from '../models/member-group';

type MemberGroupDto = LedgersComponents['schemas']['MemberGroupListItem'];

export function mapMemberGroup(dto: MemberGroupDto): MemberGroup {
  return {
    uuid: dto.uuid,
    groupType: dto.group_type,
    displayName: dto.display_name,
    memberCount: dto.member_count,
    totalMemberCount: dto.total_member_count,
  };
}
