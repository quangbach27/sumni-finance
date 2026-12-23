import { useState } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { Check, Clock, Search } from 'lucide-react';

import {
  type AccessGrant,
  accessGrantQueries,
  fundSourceUuidFromScope,
} from '@/entities/access-grants';
import {
  type FundSource,
  FundSourceIcon,
  fundSourceQueries,
  getFundSourceSubtitle,
} from '@/entities/fund-sources';
import { MemberAvatar, MemberRoleBadge, organizationQueries } from '@/entities/identities';

import { normalizeText } from '@/shared/lib/normalize-text';
import { getErrorMessage } from '@/shared/model/error-message';
import { Badge } from '@/shared/ui/shadcn/badge';
import { Button } from '@/shared/ui/shadcn/button';
import { Checkbox } from '@/shared/ui/shadcn/checkbox';
import { DialogFooter } from '@/shared/ui/shadcn/dialog';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/ui/shadcn/input-group';
import { Spinner } from '@/shared/ui/shadcn/spinner';
import { toast } from '@/shared/ui/shadcn/toast';

import { useGrantFundSources } from '../api/use-grant-fund-sources';
import { useRevokeAccessGrant } from '../api/use-revoke-access-grant';

import { RevokeGrantConfirmDialog } from './revoke-grant-confirm-dialog';

type MemberFundAccessEditorProps = {
  userId: string;
  onDone: () => void;
};

type GrantedFund = {
  grant: AccessGrant;
  /** Null when the fund source no longer exists. */
  fundSource: FundSource | null;
  label: string;
};

const fundLabel = (fundSource: FundSource) =>
  [fundSource.name, getFundSourceSubtitle(fundSource)].filter(Boolean).join(' · ');

export function MemberFundAccessEditor({ userId, onDone }: MemberFundAccessEditorProps) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  // Kept after closing so the confirm dialog keeps its text while it animates out.
  const [revokeTarget, setRevokeTarget] = useState<GrantedFund | null>(null);
  const [revokeOpen, setRevokeOpen] = useState(false);

  const { data: members } = useSuspenseQuery(organizationQueries.memberList());
  const { data: grants } = useSuspenseQuery(
    accessGrantQueries.list({ userId, resource: 'ledger_entry' }),
  );
  const { data: fundSources } = useSuspenseQuery(fundSourceQueries.list());

  const grantMutation = useGrantFundSources();
  const revokeMutation = useRevokeAccessGrant();

  const member = members.find((m) => m.userId === userId);
  const memberName = member?.displayName ?? userId;

  const fundSourceByUuid = new Map(fundSources.map((f) => [f.uuid, f]));
  const granted: GrantedFund[] = grants.flatMap((grant) => {
    const uuid = fundSourceUuidFromScope(grant.scope);
    if (!uuid) return [];
    const fundSource = fundSourceByUuid.get(uuid) ?? null;
    return [{ grant, fundSource, label: fundSource ? fundLabel(fundSource) : 'Nguồn quỹ đã xóa' }];
  });
  const grantedUuids = new Set(granted.map((g) => g.fundSource?.uuid));

  const available = fundSources.filter((f) => !grantedUuids.has(f.uuid));
  const query = normalizeText(search.trim());
  const visible = query
    ? available.filter((f) => normalizeText(fundLabel(f)).includes(query))
    : available;
  // A fund source granted meanwhile is no longer selectable.
  const toGrant = available.filter((f) => selected.has(f.uuid)).map((f) => f.uuid);

  const toggle = (uuid: string, checked: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(uuid);
      else next.delete(uuid);
      return next;
    });

  const handleGrant = async () => {
    let result;
    try {
      result = await grantMutation.mutateAsync({ userId, fundSourceUuids: toGrant });
    } catch (error) {
      toast.add({
        title: 'Không thể cấp quyền',
        description: getErrorMessage(error),
        type: 'error',
      });
      return;
    }

    if (result.failedUuids.length > 0) {
      setSelected(new Set(result.failedUuids));
      toast.add({
        title: `${result.failedUuids.length}/${toGrant.length} nguồn quỹ chưa được cấp quyền`,
        description: getErrorMessage(result.error),
        type: 'error',
      });
      return;
    }

    toast.add({ title: `Đã cấp quyền ${toGrant.length} nguồn quỹ`, type: 'success' });
    onDone();
  };

  const handleRevoke = async () => {
    if (!revokeTarget) return;
    try {
      await revokeMutation.mutateAsync(revokeTarget.grant.uuid);
    } catch (error) {
      toast.add({
        title: 'Không thể thu hồi quyền',
        description: getErrorMessage(error),
        type: 'error',
      });
      return;
    }
    toast.add({ title: 'Đã thu hồi quyền', type: 'success' });
    setRevokeOpen(false);
  };

  return (
    <>
      <div className="-mx-4 flex max-h-[60vh] flex-col gap-5 overflow-y-auto px-4">
        <div className="bg-muted/40 flex items-center gap-3 rounded-xl border px-4 py-3">
          <MemberAvatar
            name={memberName}
            pictureUrl={member?.profilePictureUrl}
            fallbackClassName="bg-primary text-primary-foreground"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{memberName}</p>
            {member && <p className="text-muted-foreground truncate text-sm">{member.email}</p>}
          </div>
          {member && <MemberRoleBadge role={member.role} />}
        </div>

        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold">Nguồn quỹ chưa cấp quyền</h3>
            {toGrant.length > 0 && (
              <Badge className="bg-primary/10 text-primary">Đã chọn {toGrant.length}</Badge>
            )}
          </div>

          {available.length === 0 ? (
            <p className="text-muted-foreground rounded-lg border border-dashed px-3 py-4 text-center text-sm">
              Đã cấp quyền mọi nguồn quỹ.
            </p>
          ) : (
            <>
              <InputGroup className="h-11">
                <InputGroupAddon>
                  <Search />
                </InputGroupAddon>
                <InputGroupInput
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm nguồn quỹ"
                  aria-label="Tìm nguồn quỹ"
                />
              </InputGroup>

              {visible.length === 0 ? (
                <p className="text-muted-foreground py-2 text-center text-sm">
                  Không tìm thấy nguồn quỹ.
                </p>
              ) : (
                <ul className="divide-y overflow-hidden rounded-xl border">
                  {visible.map((fundSource) => {
                    const checked = selected.has(fundSource.uuid);
                    return (
                      <li key={fundSource.uuid} className={cn(checked && 'bg-primary/5')}>
                        <label className="flex cursor-pointer items-center gap-4 px-4 py-3">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(value) => toggle(fundSource.uuid, value)}
                            className="size-5"
                          />
                          <FundSourceIcon type={fundSource.type} className="size-10" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold">{fundSource.name}</span>
                            <span className="text-muted-foreground block truncate text-sm">
                              {getFundSourceSubtitle(fundSource)}
                            </span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </section>

        {granted.length > 0 && (
          <section className="flex flex-col gap-2">
            <h3 className="text-muted-foreground font-semibold">Đã cấp quyền ({granted.length})</h3>
            <ul className="flex flex-col gap-2">
              {granted.map((item) => (
                <li
                  key={item.grant.uuid}
                  className="bg-muted/30 flex items-center gap-3 rounded-xl border border-dashed px-4 py-3"
                >
                  <FundSourceIcon type={item.fundSource?.type ?? 'bank'} className="size-10" />
                  <span className="text-muted-foreground min-w-0 flex-1 text-sm">{item.label}</span>
                  <span className="text-primary flex shrink-0 items-center gap-1 text-xs font-semibold">
                    <Check className="size-3.5" />
                    Đã có quyền
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive border-destructive/30 shrink-0"
                    onClick={() => {
                      setRevokeTarget(item);
                      setRevokeOpen(true);
                    }}
                  >
                    Thu hồi
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <DialogFooter className="items-center sm:justify-between">
        <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <Clock className="size-3.5" />
          Có hiệu lực ngay khi cấp
        </span>
        <div className="flex gap-2">
          <Button variant="outline" size="lg" onClick={onDone} disabled={grantMutation.isPending}>
            Hủy
          </Button>
          <Button
            size="lg"
            onClick={handleGrant}
            disabled={toGrant.length === 0 || grantMutation.isPending}
          >
            {grantMutation.isPending && <Spinner />}
            {toGrant.length > 0 ? `Cấp quyền (${toGrant.length})` : 'Cấp quyền'}
          </Button>
        </div>
      </DialogFooter>

      <RevokeGrantConfirmDialog
        open={revokeOpen}
        onOpenChange={(open) => {
          if (!open && !revokeMutation.isPending) setRevokeOpen(false);
        }}
        memberName={memberName}
        fundSourceLabel={revokeTarget?.label ?? ''}
        isPending={revokeMutation.isPending}
        onConfirm={handleRevoke}
      />
    </>
  );
}
