import { Suspense, useState } from 'react';

import { Search } from 'lucide-react';

import { InviteMemberButton } from '@/features/invite-member';

import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/ui/shadcn/input-group';
import { Skeleton } from '@/shared/ui/shadcn/skeleton';

import { InvitationsTable } from './invitations-table';

export function InvitationsTab() {
  const [search, setSearch] = useState('');

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <InputGroup className="h-10 flex-1">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo email"
            aria-label="Tìm theo email"
          />
        </InputGroup>
        <InviteMemberButton />
      </div>

      <Suspense
        fallback={
          <div className="flex flex-col gap-2" aria-busy="true">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        }
      >
        <InvitationsTable search={search} />
      </Suspense>
    </div>
  );
}
