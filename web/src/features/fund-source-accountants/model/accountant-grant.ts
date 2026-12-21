import type { GrantAction } from '@/entities/access-grants';

/** What an accountant of a fund source may do: post (create) and edit/void (update) entries. */
export const ACCOUNTANT_ENTRY_ACTIONS: GrantAction[] = ['create', 'update'];
