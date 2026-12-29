import { cn } from 'cn';

import { Badge } from '@/shared/ui/shadcn/badge';

import { getUuidColor } from '../lib/uuid-color';
import type { MemberGroup } from '../models/member-group';

type MemberGroupBadgeProps = {
  group: Pick<MemberGroup, 'uuid' | 'displayName'>;
};

export function MemberGroupBadge({ group }: MemberGroupBadgeProps) {
  return <Badge className={cn('h-6 px-2.5', getUuidColor(group.uuid))}>{group.displayName}</Badge>;
}
