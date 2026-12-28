//go:build integration

package db_test

import (
	"context"
	"errors"
	"net/http"
	"testing"

	"github.com/google/uuid"
	common "github.com/quangbach27/golang-common"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	ledgerdb "backend/internal/ledgers/adapters/db"
	"backend/internal/ledgers/adapters/db/dbmodels"
	"backend/internal/ledgers/domain"
)

func newGroup(t *testing.T, id domain.MemberGroupUUID, groupType domain.MemberGroupType, name string) *domain.MemberGroup {
	t.Helper()

	g, err := domain.NewMemberGroup(id, groupType, name)
	require.NoError(t, err)

	return g
}

func newMember(t *testing.T, id domain.MemberUUID, groupID domain.MemberGroupUUID, name string, nickname *string) *domain.Member {
	t.Helper()

	m, err := domain.NewMember(id, groupID, name, nickname)
	require.NoError(t, err)

	return m
}

func groupID() domain.MemberGroupUUID { return domain.MemberGroupUUID{UUID: common.NewUUIDv7()} }
func memberID() domain.MemberUUID     { return domain.MemberUUID{UUID: common.NewUUIDv7()} }

func requireCommonError(t *testing.T, err error, slug string, status int) {
	t.Helper()

	cerr, ok := errors.AsType[common.Error](err)
	require.True(t, ok, "expected a common.Error, got %v", err)
	assert.Equal(t, slug, cerr.ErrorSlug)
	assert.Equal(t, status, cerr.HttpErrorCode)
}

func readGroup(t *testing.T, id domain.MemberGroupUUID) dbmodels.LedgersMemberGroup {
	t.Helper()

	var g dbmodels.LedgersMemberGroup
	require.NoError(t, pgxDb.QueryRow(context.Background(),
		`SELECT uuid, org_id, group_type, display_name FROM ledgers.member_groups WHERE uuid = $1`, id,
	).Scan(&g.Uuid, &g.OrgID, &g.GroupType, &g.DisplayName))

	return g
}

func readMember(t *testing.T, id domain.MemberUUID) dbmodels.LedgersMember {
	t.Helper()

	var m dbmodels.LedgersMember
	require.NoError(t, pgxDb.QueryRow(context.Background(),
		`SELECT uuid, org_id, member_group_uuid, full_name, nickname, active FROM ledgers.members WHERE uuid = $1`, id,
	).Scan(&m.Uuid, &m.OrgID, &m.MemberGroupUuid, &m.FullName, &m.Nickname, &m.Active))

	return m
}

func TestMemberRepo_Groups(t *testing.T) {
	t.Parallel()

	ctx := context.Background()
	orgID := "org_member_groups_" + uuid.NewString()

	repo, err := ledgerdb.NewMemberRepository(pgxDb)
	require.NoError(t, err)

	campus := newGroup(t, groupID(), domain.MemberGroupTypeCampus, "Campus A")
	department := newGroup(t, groupID(), domain.MemberGroupTypeDepartment, "Finance")
	require.NoError(t, repo.CreateMemberGroups(ctx, orgID, []*domain.MemberGroup{campus, department}))

	t.Run("create stores every group", func(t *testing.T) {
		assert.Equal(t, dbmodels.LedgersMemberGroup{
			Uuid: campus.UUID(), OrgID: orgID, GroupType: domain.MemberGroupTypeCampus, DisplayName: "Campus A",
		}, readGroup(t, campus.UUID()))
		assert.Equal(t, domain.MemberGroupTypeDepartment, readGroup(t, department.UUID()).GroupType)
	})

	t.Run("a failing group rolls back the batch", func(t *testing.T) {
		fresh := newGroup(t, groupID(), domain.MemberGroupTypeCampus, "Campus B")
		require.Error(t, repo.CreateMemberGroups(ctx, orgID, []*domain.MemberGroup{fresh, campus}))

		var count int
		require.NoError(t, pgxDb.QueryRow(ctx,
			`SELECT count(*) FROM ledgers.member_groups WHERE uuid = $1`, fresh.UUID()).Scan(&count))
		assert.Zero(t, count)
	})

	t.Run("update changes only the fields that are set", func(t *testing.T) {
		want := readGroup(t, department.UUID())

		require.NoError(t, repo.UpdateMemberGroup(ctx, orgID, department.UUID(), domain.MemberGroupUpdate{}))
		assert.Equal(t, want, readGroup(t, department.UUID()))

		want.DisplayName = "Campus C"
		require.NoError(t, repo.UpdateMemberGroup(ctx, orgID, department.UUID(), domain.MemberGroupUpdate{DisplayName: new("Campus C")}))
		assert.Equal(t, want, readGroup(t, department.UUID()))

		want.GroupType = domain.MemberGroupTypeCampus
		require.NoError(t, repo.UpdateMemberGroup(ctx, orgID, department.UUID(), domain.MemberGroupUpdate{GroupType: new(domain.MemberGroupTypeCampus)}))
		assert.Equal(t, want, readGroup(t, department.UUID()))
	})

	t.Run("update of an unknown group is not found", func(t *testing.T) {
		err := repo.UpdateMemberGroup(ctx, orgID, groupID(), domain.MemberGroupUpdate{DisplayName: new("X")})
		requireCommonError(t, err, "member-group-not-found", http.StatusNotFound)
	})

	t.Run("update from another org is not found", func(t *testing.T) {
		err := repo.UpdateMemberGroup(ctx, orgID+"_other", campus.UUID(), domain.MemberGroupUpdate{DisplayName: new("X")})
		requireCommonError(t, err, "member-group-not-found", http.StatusNotFound)
		assert.Equal(t, "Campus A", readGroup(t, campus.UUID()).DisplayName)
	})
}

func TestMemberRepo_Members(t *testing.T) {
	t.Parallel()

	ctx := context.Background()
	orgID := "org_members_" + uuid.NewString()
	otherOrgID := orgID + "_other"

	repo, err := ledgerdb.NewMemberRepository(pgxDb)
	require.NoError(t, err)

	first := newGroup(t, groupID(), domain.MemberGroupTypeCampus, "Campus A")
	second := newGroup(t, groupID(), domain.MemberGroupTypeDepartment, "Finance")
	foreign := newGroup(t, groupID(), domain.MemberGroupTypeCampus, "Other org")
	require.NoError(t, repo.CreateMemberGroups(ctx, orgID, []*domain.MemberGroup{first, second}))
	require.NoError(t, repo.CreateMemberGroups(ctx, otherOrgID, []*domain.MemberGroup{foreign}))

	nickname := "An"
	member := newMember(t, memberID(), first.UUID(), "Nguyen Van An", &nickname)
	require.NoError(t, repo.CreateMembers(ctx, orgID, []*domain.Member{member}))

	assert.Equal(t, dbmodels.LedgersMember{
		Uuid: member.UUID(), OrgID: orgID, MemberGroupUuid: first.UUID(), FullName: "Nguyen Van An", Nickname: &nickname, Active: true,
	}, readMember(t, member.UUID()))

	// Each step changes some fields and expects all the others to stay as they are.
	t.Run("update changes only the fields that are set", func(t *testing.T) {
		want := readMember(t, member.UUID())

		steps := []struct {
			name   string
			update domain.MemberUpdate
			expect func()
		}{
			{"nothing set", domain.MemberUpdate{}, func() {}},
			{"full name", domain.MemberUpdate{FullName: new("Nguyen An")}, func() { want.FullName = "Nguyen An" }},
			{"group", domain.MemberUpdate{MemberGroupUUID: new(second.UUID())}, func() { want.MemberGroupUuid = second.UUID() }},
			{"deactivate", domain.MemberUpdate{Active: new(false)}, func() { want.Active = false }},
			{"nickname, still inactive", domain.MemberUpdate{Nickname: new("Annie")}, func() { want.Nickname = new("Annie") }},
			{"empty nickname clears it", domain.MemberUpdate{Nickname: new("")}, func() { want.Nickname = nil }},
			{"cleared nickname stays cleared", domain.MemberUpdate{}, func() {}},
			{"activate", domain.MemberUpdate{Active: new(true)}, func() { want.Active = true }},
		}
		for _, step := range steps {
			require.NoError(t, repo.UpdateMember(ctx, orgID, member.UUID(), step.update), step.name)
			step.expect()
			require.Equal(t, want, readMember(t, member.UUID()), step.name)
		}
	})

	t.Run("update of an unknown member is not found", func(t *testing.T) {
		err := repo.UpdateMember(ctx, orgID, memberID(), domain.MemberUpdate{FullName: new("X")})
		requireCommonError(t, err, "member-not-found", http.StatusNotFound)
	})

	t.Run("update from another org is not found", func(t *testing.T) {
		err := repo.UpdateMember(ctx, otherOrgID, member.UUID(), domain.MemberUpdate{FullName: new("X")})
		requireCommonError(t, err, "member-not-found", http.StatusNotFound)
	})

	for name, group := range map[string]domain.MemberGroupUUID{
		"unknown group":      groupID(),
		"group of other org": foreign.UUID(),
	} {
		t.Run(name+" is rejected", func(t *testing.T) {
			valid := newMember(t, memberID(), first.UUID(), "Valid", nil)
			err := repo.CreateMembers(ctx, orgID, []*domain.Member{
				valid, newMember(t, memberID(), group, "X", nil), newMember(t, memberID(), group, "Y", nil),
			})
			requireCommonError(t, err, "member-group-not-found", http.StatusBadRequest)

			cerr, ok := errors.AsType[common.Error](err)
			require.True(t, ok)
			require.Len(t, cerr.Details, 2)
			assert.Equal(t, "1", cerr.Details[0].EntityID)
			assert.Equal(t, "2", cerr.Details[1].EntityID)

			// The valid member of the batch is not stored either.
			var count int
			require.NoError(t, pgxDb.QueryRow(ctx,
				`SELECT count(*) FROM ledgers.members WHERE uuid = $1`, valid.UUID()).Scan(&count))
			assert.Zero(t, count)

			err = repo.UpdateMember(ctx, orgID, member.UUID(), domain.MemberUpdate{MemberGroupUUID: &group})
			requireCommonError(t, err, "member-group-not-found", http.StatusBadRequest)
		})
	}
}
