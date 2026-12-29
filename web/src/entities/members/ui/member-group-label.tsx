import { cn } from 'cn';

import { getUuidColor } from '../lib/uuid-color';
import type { MemberGroup } from '../models/member-group';

type MemberGroupLabelProps = {
  group: Pick<MemberGroup, 'uuid' | 'displayName'>;
};

/** A dot in the group's color and its name. */
export function MemberGroupLabel({ group }: MemberGroupLabelProps) {
  return (
    <span className="flex items-center gap-2.5">
      {/* The palette's text color fills the dot; its background is too light for one. */}
      <span
        aria-hidden
        className={cn(
          'size-2 shrink-0 rounded-full',
          getUuidColor(group.uuid),
          'bg-current dark:bg-current',
        )}
      />
      <span className="font-medium">{group.displayName}</span>
    </span>
  );
}
