BEGIN;

ALTER TABLE ledgers.ledger_entries
    DROP CONSTRAINT IF EXISTS ledger_entries_member_fk,
    DROP COLUMN IF EXISTS member_uuid;

ALTER TABLE ledgers.members
    DROP CONSTRAINT IF EXISTS members_org_uuid_unique;

COMMIT;
