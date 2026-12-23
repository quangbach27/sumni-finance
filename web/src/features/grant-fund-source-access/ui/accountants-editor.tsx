import { useState } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';
import { Info, Search } from 'lucide-react';

import { accessGrantQueries, fundSourceScope } from '@/entities/access-grants';
import { organizationQueries } from '@/entities/identities';

import { getErrorMessage } from '@/shared/model/error-message';
import { Alert, AlertDescription } from '@/shared/ui/shadcn/alert';
import { Badge } from '@/shared/ui/shadcn/badge';
import { Button } from '@/shared/ui/shadcn/button';
import { DialogFooter } from '@/shared/ui/shadcn/dialog';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/ui/shadcn/input-group';
import { toast } from '@/shared/ui/shadcn/toast';

import { useSaveFundSourceAccountants } from '../api/use-save-fund-source-accountants';
import { type AccountantRow, useAccountantDraft } from '../model/use-accountant-draft';

import { MemberRow } from './member-row';

type AccountantsEditorProps = {
  fundSourceUuid: string;
  onDone: () => void;
};

export function AccountantsEditor({ fundSourceUuid, onDone }: AccountantsEditorProps) {
  const [search, setSearch] = useState('');

  const { data: grants } = useSuspenseQuery(
    accessGrantQueries.list({ resource: 'ledger_entry', scope: fundSourceScope(fundSourceUuid) }),
  );
  const { data: accountants } = useSuspenseQuery(
    organizationQueries.memberList({ role: 'office_accountant' }),
  );

  const draft = useAccountantDraft({ grants, accountants, search });
  const { mutateAsync, isPending } = useSaveFundSourceAccountants();

  const handleSave = async () => {
    const changeCount = draft.changeCount;
    let result;
    try {
      result = await mutateAsync({
        fundSourceUuid,
        toGrant: draft.toGrant,
        toRevoke: draft.toRevoke,
      });
    } catch (error) {
      toast.add({
        title: 'Không thể lưu phân quyền',
        description: getErrorMessage(error),
        type: 'error',
      });
      return;
    }

    // Saved changes now come back from the server, so the draft starts over.
    draft.reset();

    if (result.failed > 0) {
      toast.add({
        title: `${result.failed}/${changeCount} thay đổi chưa được lưu`,
        description: getErrorMessage(result.error),
        type: 'error',
      });
      return;
    }

    toast.add({ title: 'Đã lưu phân quyền kế toán', type: 'success' });
    onDone();
  };

  const renderRowAction = (row: AccountantRow) => {
    if (row.kind === 'new') {
      return (
        <Button variant="outline" size="sm" onClick={() => draft.removeAdded(row.member.userId)}>
          Bỏ
        </Button>
      );
    }

    if (row.revoked) {
      return (
        <Button variant="outline" size="sm" onClick={() => draft.undoRevoke(row.grant.uuid)}>
          Hoàn tác
        </Button>
      );
    }

    return (
      <Button
        variant="outline"
        size="sm"
        className="text-destructive hover:text-destructive"
        onClick={() => draft.revoke(row.grant.uuid)}
      >
        Thu hồi
      </Button>
    );
  };

  const renderRow = (row: AccountantRow) => {
    if (row.kind === 'new') {
      return (
        <MemberRow
          key={`new-${row.member.userId}`}
          name={row.member.displayName}
          email={row.member.email}
          pictureUrl={row.member.profilePictureUrl}
          badge={<Badge variant="secondary">Mới</Badge>}
          action={renderRowAction(row)}
        />
      );
    }

    return (
      <MemberRow
        key={row.grant.uuid}
        name={row.member?.displayName ?? row.grant.userId}
        email={row.member?.email ?? 'Không còn vai trò Kế toán'}
        pictureUrl={row.member?.profilePictureUrl}
        badge={row.revoked && <Badge variant="destructive">Sẽ thu hồi</Badge>}
        action={renderRowAction(row)}
        pendingRemoval={row.revoked}
        emphasized
      />
    );
  };

  const hasChanges = draft.changeCount > 0;

  return (
    <>
      <div className="-mx-4 flex max-h-[60vh] flex-col gap-5 overflow-y-auto px-4">
        <Alert className="border-primary/20 bg-primary/5">
          <Info />
          <AlertDescription className="text-foreground">
            <p>
              Kế toán được <strong>ghi, sửa và hủy bút toán</strong> của quỹ này. Thu hồi quyền
              không xóa bút toán đã ghi.
            </p>
          </AlertDescription>
        </Alert>

        <section className="flex flex-col gap-2">
          <h3 className="font-medium">Thêm kế toán</h3>
          <InputGroup className="h-10">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên hoặc email"
              aria-label="Tìm kế toán theo tên hoặc email"
            />
          </InputGroup>

          {draft.hasNoneAvailable ? (
            <p className="text-muted-foreground text-xs">
              Không có gợi ý: chưa thành viên sổ cái nào khác có vai trò Kế toán.
            </p>
          ) : draft.suggestions.length === 0 ? (
            <p className="text-muted-foreground text-xs">Không tìm thấy kế toán phù hợp.</p>
          ) : (
            <div className="overflow-hidden rounded-lg border">
              <p className="bg-muted/50 text-muted-foreground border-b px-3 py-1.5 text-xs">
                Gợi ý · thành viên sổ cái có vai trò Kế toán
              </p>
              <ul className="max-h-56 divide-y overflow-y-auto">
                {draft.suggestions.map((member) => (
                  <MemberRow
                    key={member.userId}
                    name={member.displayName}
                    email={member.email}
                    pictureUrl={member.profilePictureUrl}
                    action={
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-primary hover:text-primary"
                        onClick={() => {
                          draft.add(member.userId);
                          setSearch('');
                        }}
                      >
                        Thêm
                      </Button>
                    }
                  />
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-medium">Kế toán của quỹ</h3>
            <span className="text-muted-foreground text-sm">
              {hasChanges
                ? `${draft.countAfterSave} người sau khi lưu`
                : `${draft.rows.length} người`}
            </span>
          </div>
          {draft.rows.length === 0 ? (
            <p className="text-muted-foreground rounded-lg border border-dashed px-3 py-4 text-center text-sm">
              Chưa có kế toán nào được phân quyền cho quỹ này.
            </p>
          ) : (
            <ul className="divide-y overflow-hidden rounded-lg border">
              {draft.rows.map(renderRow)}
            </ul>
          )}
        </section>
      </div>

      <DialogFooter className="items-center sm:justify-between">
        <span className="text-muted-foreground text-xs">
          {hasChanges ? 'Có hiệu lực ngay khi lưu' : 'Chưa có thay đổi'}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onDone} disabled={isPending}>
            Hủy
          </Button>
          <Button onClick={handleSave} disabled={!hasChanges || isPending}>
            {hasChanges ? `Lưu ${draft.changeCount} thay đổi` : 'Lưu phân quyền'}
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}
