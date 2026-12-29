import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';

import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';

import { useDebouncedValue } from '@/shared/lib/hooks/use-debounced-value';
import { Button } from '@/shared/ui/shadcn/button';
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/shared/ui/shadcn/combobox';
import { Spinner } from '@/shared/ui/shadcn/spinner';

import { queries } from '../api/members.queries';
import type { MemberRef } from '../models/member';

import { MemberLabel } from './member-label';

type OpenChangeHandler = NonNullable<ComponentProps<typeof Combobox>['onOpenChange']>;

type MemberComboboxProps = {
  value: MemberRef | null;
  onChange: (member: MemberRef | null) => void;
  /** A `ComboboxTrigger`. */
  children: ReactNode;
  /** Label of the button that removes the member; without it there is no such button. */
  clearLabel?: string;
  /** Controls the popup, e.g. when a grid owns it. */
  open?: boolean;
  onOpenChange?: OpenChangeHandler;
  disabled?: boolean;
  contentProps?: ComponentProps<typeof ComboboxContent>;
};

/** Picks one active member from a searchable popup that loads more members on scroll. */
export function MemberCombobox({
  value,
  onChange,
  children,
  clearLabel,
  open: controlledOpen,
  onOpenChange,
  disabled,
  contentProps,
}: MemberComboboxProps) {
  const [innerOpen, setInnerOpen] = useState(false);
  const open = controlledOpen ?? innerOpen;

  const [text, setText] = useState('');
  const search = useDebouncedValue(text.trim());

  const { data, isPending, isError, isFetching, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      ...queries.infiniteList({ active: true, search: search || undefined }),
      enabled: open,
      placeholderData: keepPreviousData,
    });
  const members: MemberRef[] = data?.pages.flatMap((page) => page.items) ?? [];

  const retryButton = (onRetry: () => void) => (
    <span className="flex items-center justify-center gap-1">
      Không tải được thành viên.
      <Button type="button" variant="link" size="sm" className="px-1" onClick={onRetry}>
        Thử lại
      </Button>
    </span>
  );

  const getEmptyContent = () => {
    if (isError) return retryButton(() => void refetch());
    if (isPending || isFetching) return <Spinner />;
    return search ? 'Không tìm thấy.' : 'Chưa có thành viên nào.';
  };

  return (
    <Combobox
      open={open}
      onOpenChange={(next, details) => {
        setInnerOpen(next);
        onOpenChange?.(next, details);
      }}
      disabled={disabled}
      items={members}
      value={value}
      onValueChange={(member) => member && onChange(member)}
      itemToStringLabel={(member) => member.fullName}
      isItemEqualToValue={(a, b) => a.uuid === b.uuid}
      // The API searches.
      filter={null}
      inputValue={text}
      // Anything but typing (a pick, closing the popup) starts over with an empty search.
      onInputValueChange={(next, { reason }) => setText(reason === 'input-change' ? next : '')}
      autoHighlight
    >
      {children}
      <ComboboxContent {...contentProps} className="min-w-64">
        <ComboboxInput showTrigger={false} placeholder="Tìm thành viên..." />
        <ComboboxEmpty>{getEmptyContent()}</ComboboxEmpty>
        <ComboboxList className="mt-1">
          <ComboboxCollection>
            {(member: MemberRef) => (
              <ComboboxItem key={member.uuid} value={member}>
                <MemberLabel member={member} />
              </ComboboxItem>
            )}
          </ComboboxCollection>
          {members.length > 0 && isError && (
            <div className="text-muted-foreground py-1 text-sm">
              {retryButton(() => void fetchNextPage())}
            </div>
          )}
          {hasNextPage && !isError && (
            <LoadMore isLoading={isFetching} onVisible={() => void fetchNextPage()} />
          )}
        </ComboboxList>
        {clearLabel && value && (
          <div className="border-t p-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={() => {
                onChange(null);
                setInnerOpen(false);
              }}
            >
              {clearLabel}
            </Button>
          </div>
        )}
      </ComboboxContent>
    </Combobox>
  );
}

/** The end of the list: asks for the next page when it is scrolled into view. */
function LoadMore({ isLoading, onVisible }: { isLoading: boolean; onVisible: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  // Observing again after each load reports the current state, so a page too short to push
  // this out of view loads the next one.
  useEffect(() => {
    const element = ref.current;
    if (!element || isLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onVisible();
      },
      { root: element.parentElement, rootMargin: '40px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [isLoading, onVisible]);

  return (
    <div ref={ref} className="flex h-8 items-center justify-center">
      {isLoading && <Spinner />}
    </div>
  );
}
