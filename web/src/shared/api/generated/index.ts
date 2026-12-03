import type {
  components as AuthorizationComponents,
  paths as AuthorizationPaths,
} from './authorization.gen';
import type {
  components as LedgersComponents,
  paths as LedgersPaths,
} from './ledgers.gen';

export type paths = AuthorizationPaths & LedgersPaths;
export type { AuthorizationComponents, LedgersComponents };
