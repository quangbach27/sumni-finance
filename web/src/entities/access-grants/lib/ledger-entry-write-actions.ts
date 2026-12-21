import type { GrantAction } from '../models/access-grant';

/** What a writer of a fund source may do: post (create) and edit/void (update) entries. */
export const LEDGER_ENTRY_WRITE_ACTIONS: GrantAction[] = ['create', 'update'];
