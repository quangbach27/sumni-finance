//go:build integration

package db_test

import (
	"context"
	"testing"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	ledgerdb "backend/internal/ledgers/adapters/db"
	"backend/internal/ledgers/apps/queries"
	"backend/internal/ledgers/domain"
	"backend/internal/shared"
)

func TestMemberReadModel_ListMembers(t *testing.T) {
	t.Parallel()

	ctx := context.Background()
	orgID := "org_member_rm_" + uuid.NewString()
	otherOrgID := orgID + "_other"

	repo, err := ledgerdb.NewMemberRepository(pgxDb)
	require.NoError(t, err)
	readModel, err := ledgerdb.NewMemberReadModel(pgxDb)
	require.NoError(t, err)

	campus := newGroup(t, groupID(), domain.MemberGroupTypeCampus, "Campus A")
	finance := newGroup(t, groupID(), domain.MemberGroupTypeDepartment, "Finance")
	foreign := newGroup(t, groupID(), domain.MemberGroupTypeCampus, "Other org")
	require.NoError(t, repo.CreateMemberGroups(ctx, orgID, []*domain.MemberGroup{campus, finance}))
	require.NoError(t, repo.CreateMemberGroups(ctx, otherOrgID, []*domain.MemberGroup{foreign}))

	add := func(org string, group *domain.MemberGroup, name string, nickname *string) domain.MemberUUID {
		m := newMember(t, memberID(), group.UUID(), name, nickname)
		require.NoError(t, repo.CreateMembers(ctx, org, []*domain.Member{m}))
		return m.UUID()
	}

	// Inserted out of order, so the sort is visible.
	add(orgID, finance, "Trần Bình", new("Benny 100%"))
	add(orgID, campus, "Nguyễn Văn Đức", new("Dan"))
	an := add(orgID, campus, "ân lê", nil)
	add(orgID, finance, "Duc Pham", nil)
	add(otherOrgID, foreign, "Nguyễn Văn Đức", new("Dan"))
	require.NoError(t, repo.UpdateMember(ctx, orgID, an, domain.MemberUpdate{Active: new(false)}))

	firstPage, err := shared.NewPageRequest(1, 100)
	require.NoError(t, err)

	list := func(t *testing.T, q queries.ListMembers) ([]string, shared.PageInfo) {
		t.Helper()

		if q.Page == (shared.PageRequest{}) {
			q.Page = firstPage
		}
		result, err := readModel.ListMembers(ctx, orgID, q)
		require.NoError(t, err)

		names := make([]string, 0, len(result.Items))
		for _, m := range result.Items {
			names = append(names, m.FullName)
		}

		return names, result.Page
	}

	const anName, ducName, binhName, phamName = "ân lê", "Nguyễn Văn Đức", "Trần Bình", "Duc Pham"
	campusID, financeID, foreignID := campus.UUID(), finance.UUID(), foreign.UUID()

	cases := []struct {
		name  string
		query queries.ListMembers
		want  []string
	}{
		{"all, sorted ignoring case and accents", queries.ListMembers{}, []string{anName, phamName, ducName, binhName}},
		{"group", queries.ListMembers{MemberGroupUUID: &campusID}, []string{anName, ducName}},
		{"group of another org", queries.ListMembers{MemberGroupUUID: &foreignID}, []string{}},
		{"active", queries.ListMembers{Active: new(true)}, []string{phamName, ducName, binhName}},
		{"inactive", queries.ListMembers{Active: new(false)}, []string{anName}},
		{"search without accents", queries.ListMembers{Search: new("nguyen van duc")}, []string{ducName}},
		{"search matches plain and accented names", queries.ListMembers{Search: new("duc")}, []string{phamName, ducName}},
		{"accented uppercase search matches plain names", queries.ListMembers{Search: new("ĐỨC")}, []string{phamName, ducName}},
		{"decomposed accents in the search", queries.ListMembers{Search: new("bi\u0300nh")}, []string{binhName}},
		{"search by nickname", queries.ListMembers{Search: new("dan")}, []string{ducName}},
		{"search does not match across name and nickname", queries.ListMembers{Search: new("duc dan")}, []string{}},
		{"percent is plain text", queries.ListMembers{Search: new("%")}, []string{binhName}},
		{"underscore is plain text", queries.ListMembers{Search: new("_")}, []string{}},
		{"filters are combined", queries.ListMembers{MemberGroupUUID: &financeID, Active: new(true), Search: new("duc")}, []string{phamName}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			names, page := list(t, tc.query)
			assert.Equal(t, tc.want, names)
			assert.Equal(t, len(tc.want), page.TotalCount)
		})
	}

	t.Run("pages", func(t *testing.T) {
		for page, want := range map[int][]string{1: {anName, phamName, ducName}, 2: {binhName}, 3: {}} {
			req, err := shared.NewPageRequest(page, 3)
			require.NoError(t, err)

			names, info := list(t, queries.ListMembers{Page: req})
			assert.Equal(t, want, names)
			assert.Equal(t, shared.PageInfo{Page: page, PageSize: 3, TotalCount: 4}, info)
		}
	})
}

func TestMemberReadModel_ListMemberGroups(t *testing.T) {
	t.Parallel()

	ctx := context.Background()
	orgID := "org_member_groups_rm_" + uuid.NewString()
	otherOrgID := orgID + "_other"

	repo, err := ledgerdb.NewMemberRepository(pgxDb)
	require.NoError(t, err)
	readModel, err := ledgerdb.NewMemberReadModel(pgxDb)
	require.NoError(t, err)

	// Created out of order, so the sort is visible.
	finance := newGroup(t, groupID(), domain.MemberGroupTypeDepartment, "Finance")
	empty := newGroup(t, groupID(), domain.MemberGroupTypeCampus, "Đà Nẵng")
	inactive := newGroup(t, groupID(), domain.MemberGroupTypeCampus, "campus B")
	foreign := newGroup(t, groupID(), domain.MemberGroupTypeCampus, "Other org")
	require.NoError(t, repo.CreateMemberGroups(ctx, orgID, []*domain.MemberGroup{finance, empty, inactive}))
	require.NoError(t, repo.CreateMemberGroups(ctx, otherOrgID, []*domain.MemberGroup{foreign}))

	add := func(org string, group *domain.MemberGroup, active bool) {
		m := newMember(t, memberID(), group.UUID(), "An", nil)
		require.NoError(t, repo.CreateMembers(ctx, org, []*domain.Member{m}))
		if !active {
			require.NoError(t, repo.UpdateMember(ctx, org, m.UUID(), domain.MemberUpdate{Active: new(false)}))
		}
	}
	add(orgID, finance, true)
	add(orgID, finance, true)
	add(orgID, finance, false)
	add(orgID, inactive, false)
	add(otherOrgID, foreign, true)

	t.Run("sorted groups of the org with their active and total members counted", func(t *testing.T) {
		groups, err := readModel.ListMemberGroups(ctx, orgID)
		require.NoError(t, err)
		assert.Equal(t, []queries.MemberGroup{
			{UUID: inactive.UUID().String(), GroupType: domain.MemberGroupTypeCampus, DisplayName: "campus B", MemberCount: 0, TotalMemberCount: 1},
			{UUID: empty.UUID().String(), GroupType: domain.MemberGroupTypeCampus, DisplayName: "Đà Nẵng", MemberCount: 0, TotalMemberCount: 0},
			{UUID: finance.UUID().String(), GroupType: domain.MemberGroupTypeDepartment, DisplayName: "Finance", MemberCount: 2, TotalMemberCount: 3},
		}, groups)
	})

	t.Run("an org without groups gets an empty list", func(t *testing.T) {
		groups, err := readModel.ListMemberGroups(ctx, orgID+"_none")
		require.NoError(t, err)
		assert.Equal(t, []queries.MemberGroup{}, groups)
	})
}

func TestMemberReadModel_GetMember(t *testing.T) {
	t.Parallel()

	ctx := context.Background()
	orgID := "org_member_get_" + uuid.NewString()

	repo, err := ledgerdb.NewMemberRepository(pgxDb)
	require.NoError(t, err)
	readModel, err := ledgerdb.NewMemberReadModel(pgxDb)
	require.NoError(t, err)

	group := newGroup(t, groupID(), domain.MemberGroupTypeCampus, "Campus A")
	require.NoError(t, repo.CreateMemberGroups(ctx, orgID, []*domain.MemberGroup{group}))
	member := newMember(t, memberID(), group.UUID(), "Nguyễn An", nil)
	require.NoError(t, repo.CreateMembers(ctx, orgID, []*domain.Member{member}))

	got, err := readModel.GetMember(ctx, orgID, member.UUID())
	require.NoError(t, err)
	assert.Equal(t, "Nguyễn An", got.FullName)
	assert.Equal(t, "Campus A", got.Group.DisplayName)

	_, err = readModel.GetMember(ctx, orgID+"_other", member.UUID())
	require.ErrorContains(t, err, "member-not-found")
}
