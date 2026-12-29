BEGIN;

-- target of the composite (org_id, member_uuid) foreign key
ALTER TABLE ledgers.members
    ADD CONSTRAINT members_org_uuid_unique UNIQUE (org_id, uuid);

-- The member the entry is about, optional. Always of the entry's own org.
ALTER TABLE ledgers.ledger_entries
    ADD COLUMN member_uuid uuid,
    ADD CONSTRAINT ledger_entries_member_fk
        FOREIGN KEY (org_id, member_uuid) REFERENCES ledgers.members (org_id, uuid);

COMMIT;
