-- name: CreateMemberGroup :exec
INSERT INTO ledgers.member_groups (
    org_id,
    uuid,
    group_type,
    display_name
)
VALUES (
    @org_id,
    @uuid,
    @group_type,
    @display_name
);

-- A null argument keeps the column. The cast makes sqlc generate a pointer,
-- because the column's Go type override is not nullable.
-- name: UpdateMemberGroup :execrows
UPDATE ledgers.member_groups
SET group_type = COALESCE(sqlc.narg('group_type')::text, group_type),
    display_name = COALESCE(sqlc.narg('display_name'), display_name)
WHERE org_id = @org_id
  AND uuid = @uuid;

-- name: CreateMember :exec
INSERT INTO ledgers.members (
    org_id,
    uuid,
    member_group_uuid,
    full_name,
    nickname,
    active
)
VALUES (
    @org_id,
    @uuid,
    @member_group_uuid,
    @full_name,
    sqlc.narg('nickname'),
    @active
);

-- A null argument keeps the column. An empty nickname clears it. The cast makes
-- sqlc generate a pointer, because the column's Go type override is not nullable.
-- name: UpdateMember :execrows
UPDATE ledgers.members
SET member_group_uuid = COALESCE(sqlc.narg('member_group_uuid')::uuid, member_group_uuid),
    full_name = COALESCE(sqlc.narg('full_name'), full_name),
    nickname = NULLIF(COALESCE(sqlc.narg('nickname'), nickname), ''),
    active = COALESCE(sqlc.narg('active'), active)
WHERE org_id = @org_id
  AND uuid = @uuid;
