import type { MemberRow } from '../model/schema';

import type { CreateMembersRequest } from './use-create-members';

export function toCreateMembersRequest(rows: MemberRow[]): CreateMembersRequest {
  return {
    members: rows.map((row) => ({
      full_name: row.fullName,
      ...(row.nickname && { nickname: row.nickname }),
      member_group_uuid: row.memberGroupUuid,
    })),
  };
}
