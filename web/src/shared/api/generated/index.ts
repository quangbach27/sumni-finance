import type {
  components as AuthorizationComponents,
  paths as AuthorizationPaths,
} from './authorization.gen';
import type { components as IdentityComponents, paths as IdentityPaths } from './identity.gen';
import type { components as LedgersComponents, paths as LedgersPaths } from './ledgers.gen';

export type paths = AuthorizationPaths & IdentityPaths & LedgersPaths;
export type { AuthorizationComponents, IdentityComponents, LedgersComponents };
