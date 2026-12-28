-- name: InsertMemberGroups :copyfrom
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

-- name: ListMemberGroupUUIDs :many
SELECT uuid
FROM ledgers.member_groups
WHERE org_id = @org_id
  AND uuid = ANY(@uuids::uuid[]);

-- name: InsertMembers :copyfrom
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
    @nickname,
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

-- Search ignores case and accents. strpos instead of LIKE, so % and _ in the
-- search are plain text. The newline keeps a search from matching across the full
-- name and the nickname. Keep the filters identical in CountMembers.
-- name: ListMembers :many
SELECT
    m.*,
    g.group_type,
    g.display_name AS group_display_name
FROM ledgers.members m
JOIN ledgers.member_groups g ON g.uuid = m.member_group_uuid
WHERE m.org_id = @org_id
  AND (sqlc.narg('member_group_uuid')::uuid IS NULL OR m.member_group_uuid = sqlc.narg('member_group_uuid')::uuid)
  AND (sqlc.narg('active')::boolean IS NULL OR m.active = sqlc.narg('active')::boolean)
  AND (
    sqlc.narg('search')::text IS NULL
    OR strpos(
      lower(unaccent(concat_ws(E'\n', m.full_name, m.nickname))),
      lower(unaccent(sqlc.narg('search')::text))
    ) > 0
  )
ORDER BY lower(unaccent(m.full_name)), m.uuid
LIMIT @page_limit
OFFSET @page_offset;

-- name: GetMember :one
SELECT
    m.*,
    g.group_type,
    g.display_name AS group_display_name
FROM ledgers.members m
JOIN ledgers.member_groups g ON g.uuid = m.member_group_uuid
WHERE m.org_id = @org_id
  AND m.uuid = @uuid;

-- name: ListMemberActiveStates :many
SELECT uuid, active
FROM ledgers.members
WHERE org_id = @org_id
  AND uuid = ANY(@uuids::uuid[]);

-- name: CountMembers :one
SELECT count(*)
FROM ledgers.members m
WHERE m.org_id = @org_id
  AND (sqlc.narg('member_group_uuid')::uuid IS NULL OR m.member_group_uuid = sqlc.narg('member_group_uuid')::uuid)
  AND (sqlc.narg('active')::boolean IS NULL OR m.active = sqlc.narg('active')::boolean)
  AND (
    sqlc.narg('search')::text IS NULL
    OR strpos(
      lower(unaccent(concat_ws(E'\n', m.full_name, m.nickname))),
      lower(unaccent(sqlc.narg('search')::text))
    ) > 0
  );

-- member_count counts active members only, total_member_count all of them. Groups
-- without members are kept with counts of 0.
-- name: ListMemberGroups :many
SELECT
    g.uuid,
    g.group_type,
    g.display_name,
    count(m.uuid) FILTER (WHERE m.active) AS member_count,
    count(m.uuid) AS total_member_count
FROM ledgers.member_groups g
LEFT JOIN ledgers.members m
  ON m.org_id = g.org_id
  AND m.member_group_uuid = g.uuid
WHERE g.org_id = @org_id
GROUP BY g.uuid
ORDER BY lower(unaccent(g.display_name)), g.uuid;
