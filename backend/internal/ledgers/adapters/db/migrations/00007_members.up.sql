BEGIN;

-- Used by the accent-insensitive member search.
CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;

-- group_type has no check on purpose: the allowed values change often and are
-- validated by the backend (models.MemberGroupType).
CREATE TABLE ledgers.member_groups (
    uuid         uuid PRIMARY KEY,
    org_id       text NOT NULL,
    group_type   text NOT NULL,
    display_name text NOT NULL,
    created_at   timestamptz NOT NULL DEFAULT now(),
    -- target of the composite (org_id, member_group_uuid) foreign key
    CONSTRAINT member_groups_org_uuid_unique UNIQUE (org_id, uuid)
);

CREATE TABLE ledgers.members (
    uuid              uuid PRIMARY KEY,
    org_id            text NOT NULL,
    member_group_uuid uuid NOT NULL,
    full_name         text NOT NULL,
    nickname          text,
    active            boolean NOT NULL DEFAULT true,
    created_at        timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT members_member_group_fk
        FOREIGN KEY (org_id, member_group_uuid) REFERENCES ledgers.member_groups (org_id, uuid)
);

COMMIT;
