import { Fragment } from 'react/jsx-runtime';

import { Link, useMatches } from '@tanstack/react-router';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/shared/ui/shadcn/breadcrumb';
import { Separator } from '@/shared/ui/shadcn/separator';
import { SidebarTrigger } from '@/shared/ui/shadcn/sidebar';

type Crumb = { label: string; to: string };
type Matches = ReturnType<typeof useMatches>;

const fillParams = (to: string, params: Record<string, string>) =>
  to.replace(/\$(\w+)/g, (_, key: string) => encodeURIComponent(params[key] ?? ''));

const buildTrail = (matches: Matches): Crumb[] => {
  const trail = new Map<string, Crumb>();
  const add = (crumb: Crumb) => {
    if (!trail.has(crumb.to)) trail.set(crumb.to, crumb);
  };

  for (const match of matches) {
    const { crumb, parentCrumbs } = match.staticData;
    if (!crumb) continue;

    const params = match.params as Record<string, string>;
    for (const parent of parentCrumbs ?? []) {
      add({ label: parent.label, to: fillParams(parent.to, params) });
    }
    add({ label: crumb, to: match.pathname });
  }

  return [...trail.values()];
};

function AppBreadcrumb() {
  const trail = useMatches({ select: buildTrail });

  if (trail.length === 0) return null;

  const lastIndex = trail.length - 1;
  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        {trail.map((crumb, i) => {
          const isLast = i === lastIndex;
          // On mobile, keep the immediate parent so there's a way back.
          const isParent = i === lastIndex - 1;
          const mobileVisible = isLast || isParent;

          return (
            <Fragment key={crumb.to}>
              <BreadcrumbItem className={mobileVisible ? 'min-w-0' : 'hidden md:inline-flex'}>
                {isLast ? (
                  <BreadcrumbPage className="truncate">{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link to={crumb.to} />} className="truncate">
                    {crumb.label}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isLast && (
                <BreadcrumbSeparator className={isParent ? undefined : 'hidden md:block'} />
              )}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export function AppHeader() {
  return (
    <header className="flex items-center gap-3 border border-b p-3">
      <SidebarTrigger />
      <Separator orientation="vertical" />
      <AppBreadcrumb />
    </header>
  );
}
