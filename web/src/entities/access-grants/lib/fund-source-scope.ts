const FUND_SOURCE_SCOPE_PREFIX = 'fund_source/';

/** The grant scope of one fund source: "fund_source/<uuid>". */
export const fundSourceScope = (fundSourceUuid: string) =>
  `${FUND_SOURCE_SCOPE_PREFIX}${fundSourceUuid}`;

/** The fund source uuid of a "fund_source/<uuid>" scope; null for any other scope. */
export const fundSourceUuidFromScope = (scope: string | null) =>
  scope?.startsWith(FUND_SOURCE_SCOPE_PREFIX)
    ? scope.slice(FUND_SOURCE_SCOPE_PREFIX.length) || null
    : null;
