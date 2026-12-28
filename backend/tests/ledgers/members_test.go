//go:build component

package ledgers_test

import (
	"context"
	"net/http"
	"strings"
	"testing"

	common "github.com/quangbach27/golang-common"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"backend/internal/ledgers/apps/models"
	ledgersClients "backend/internal/ledgers/ports/http/clients"
	"backend/internal/shared"
	"backend/tests/utils"
)

type storedGroup struct {
	OrgID       string
	GroupType   string
	DisplayName string
}

type storedMember struct {
	OrgID     string
	GroupUUID models.MemberGroupUUID
	FullName  string
	Nickname  *string
	Active    bool
}

// Members have no GET endpoint yet, so the tests read the stored rows.
func readStoredGroup(t *testing.T, id models.MemberGroupUUID) storedGroup {
	t.Helper()

	var g storedGroup
	require.NoError(t, utils.DB.QueryRow(context.Background(),
		"SELECT org_id, group_type, display_name FROM ledgers.member_groups WHERE uuid = $1", id,
	).Scan(&g.OrgID, &g.GroupType, &g.DisplayName))

	return g
}

func readStoredMember(t *testing.T, id models.MemberUUID) storedMember {
	t.Helper()

	var m storedMember
	require.NoError(t, utils.DB.QueryRow(context.Background(),
		"SELECT org_id, member_group_uuid, full_name, nickname, active FROM ledgers.members WHERE uuid = $1", id,
	).Scan(&m.OrgID, &m.GroupUUID, &m.FullName, &m.Nickname, &m.Active))

	return m
}

func createMemberGroups(
	t *testing.T,
	clients *utils.TestClients,
	token string,
	groups ...ledgersClients.MemberGroupInput,
) *ledgersClients.CreateMemberGroupsClientResponse {
	t.Helper()

	resp, err := clients.Ledgers.CreateMemberGroupsWithResponse(
		context.Background(), ledgersClients.CreateMemberGroupsRequest{Groups: groups}, utils.AuthEditorFn(token))
	require.NoError(t, err)

	return resp
}

// createMemberGroup creates one campus group and requires a 201.
func createMemberGroup(t *testing.T, clients *utils.TestClients, token, name string) models.MemberGroupUUID {
	t.Helper()

	resp := createMemberGroups(t, clients, token,
		ledgersClients.MemberGroupInput{GroupType: models.MemberGroupTypeCampus, DisplayName: name})
	require.Equal(t, http.StatusCreated, resp.StatusCode(), "body: %s", string(resp.Body))
	require.Len(t, resp.JSON201.MemberGroupUuids, 1)

	return resp.JSON201.MemberGroupUuids[0]
}

func createMember(
	t *testing.T,
	clients *utils.TestClients,
	token string,
	body ledgersClients.CreateMemberRequest,
) *ledgersClients.CreateMemberClientResponse {
	t.Helper()

	resp, err := clients.Ledgers.CreateMemberWithResponse(context.Background(), body, utils.AuthEditorFn(token))
	require.NoError(t, err)

	return resp
}

func updateMember(
	t *testing.T,
	clients *utils.TestClients,
	token string,
	id models.MemberUUID,
	body ledgersClients.UpdateMemberRequest,
) *ledgersClients.UpdateMemberClientResponse {
	t.Helper()

	resp, err := clients.Ledgers.UpdateMemberWithResponse(context.Background(), id, body, utils.AuthEditorFn(token))
	require.NoError(t, err)

	return resp
}

func updateMemberGroup(
	t *testing.T,
	clients *utils.TestClients,
	token string,
	id models.MemberGroupUUID,
	body ledgersClients.UpdateMemberGroupRequest,
) *ledgersClients.UpdateMemberGroupClientResponse {
	t.Helper()

	resp, err := clients.Ledgers.UpdateMemberGroupWithResponse(context.Background(), id, body, utils.AuthEditorFn(token))
	require.NoError(t, err)

	return resp
}

func requireSlug(t *testing.T, status int, resp *ledgersClients.ErrorResponse, body []byte, wantStatus int, slug string) {
	t.Helper()

	require.Equal(t, wantStatus, status, "body: %s", string(body))
	require.NotNil(t, resp)
	assert.Equal(t, slug, resp.Slug)
}

func TestMemberGroups(t *testing.T) {
	t.Parallel()

	ctx := context.Background()
	clients := utils.NewTestClients(t)
	orgID := "org-" + common.NewUUIDv7().String()
	token := newOrgUserToken(orgID)

	countGroups := func() int {
		var n int
		require.NoError(t, utils.DB.QueryRow(ctx, "SELECT count(*) FROM ledgers.member_groups WHERE org_id = $1", orgID).Scan(&n))
		return n
	}

	created := createMemberGroups(t, clients, token,
		ledgersClients.MemberGroupInput{GroupType: models.MemberGroupTypeCampus, DisplayName: " Campus A "},
		ledgersClients.MemberGroupInput{GroupType: models.MemberGroupTypeDepartment, DisplayName: "Finance"},
	)
	require.Equal(t, http.StatusCreated, created.StatusCode(), "body: %s", string(created.Body))
	ids := created.JSON201.MemberGroupUuids
	require.Len(t, ids, 2)
	assert.Equal(t, storedGroup{orgID, "campus", "Campus A"}, readStoredGroup(t, ids[0]))
	assert.Equal(t, storedGroup{orgID, "department", "Finance"}, readStoredGroup(t, ids[1]))

	t.Run("an invalid group fails the whole batch", func(t *testing.T) {
		before := countGroups()

		resp := createMemberGroups(t, clients, token,
			ledgersClients.MemberGroupInput{GroupType: models.MemberGroupTypeCampus, DisplayName: "Valid"},
			ledgersClients.MemberGroupInput{DisplayName: " "},
		)
		requireSlug(t, resp.StatusCode(), resp.JSON400, resp.Body, http.StatusBadRequest, "invalid-member-groups")
		assert.Equal(t, []string{"group-type-required", "display-name-required"}, errorSlugs(resp.JSON400))
		for _, d := range *resp.JSON400.Details {
			assert.Equal(t, new("1"), d.EntityId)
		}
		assert.Equal(t, before, countGroups())
	})

	t.Run("an empty batch is rejected", func(t *testing.T) {
		resp := createMemberGroups(t, clients, token, []ledgersClients.MemberGroupInput{}...)
		requireSlug(t, resp.StatusCode(), resp.JSON400, resp.Body, http.StatusBadRequest, "member-groups-required")
	})

	t.Run("an unknown group type is rejected", func(t *testing.T) {
		before := countGroups()

		resp, err := clients.Ledgers.CreateMemberGroupsWithBodyWithResponse(ctx, "application/json",
			strings.NewReader(`{"groups":[{"group_type":"unknown","display_name":"X"}]}`), utils.AuthEditorFn(token))
		require.NoError(t, err)
		assert.Equal(t, http.StatusBadRequest, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, before, countGroups())
	})

	t.Run("update changes only the fields that are sent", func(t *testing.T) {
		resp := updateMemberGroup(t, clients, token, ids[1], ledgersClients.UpdateMemberGroupRequest{DisplayName: new(" Media ")})
		require.Equal(t, http.StatusNoContent, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, storedGroup{orgID, "department", "Media"}, readStoredGroup(t, ids[1]))

		resp = updateMemberGroup(t, clients, token, ids[1], ledgersClients.UpdateMemberGroupRequest{GroupType: new(models.MemberGroupTypeCampus)})
		require.Equal(t, http.StatusNoContent, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, storedGroup{orgID, "campus", "Media"}, readStoredGroup(t, ids[1]))
	})

	t.Run("a blank display name is rejected", func(t *testing.T) {
		resp := updateMemberGroup(t, clients, token, ids[0], ledgersClients.UpdateMemberGroupRequest{DisplayName: new(" ")})
		requireSlug(t, resp.StatusCode(), resp.JSON400, resp.Body, http.StatusBadRequest, "invalid-member-group")
		assert.Equal(t, []string{"display-name-required"}, errorSlugs(resp.JSON400))
	})

	t.Run("an unknown group and another org's group are not found", func(t *testing.T) {
		body := ledgersClients.UpdateMemberGroupRequest{DisplayName: new("X")}

		resp := updateMemberGroup(t, clients, token, models.MemberGroupUUID{UUID: common.NewUUIDv7()}, body)
		requireSlug(t, resp.StatusCode(), resp.JSON404, resp.Body, http.StatusNotFound, "member-group-not-found")

		resp = updateMemberGroup(t, clients, newUserToken(), ids[0], body)
		requireSlug(t, resp.StatusCode(), resp.JSON404, resp.Body, http.StatusNotFound, "member-group-not-found")
		assert.Equal(t, "Campus A", readStoredGroup(t, ids[0]).DisplayName)
	})
}

func TestMembers(t *testing.T) {
	t.Parallel()

	ctx := context.Background()
	clients := utils.NewTestClients(t)
	orgID := "org-" + common.NewUUIDv7().String()
	token := newOrgUserToken(orgID)
	otherToken := newUserToken()

	first := createMemberGroup(t, clients, token, "Campus A")
	second := createMemberGroup(t, clients, token, "Campus B")
	foreign := createMemberGroup(t, clients, otherToken, "Other org")
	unknown := models.MemberGroupUUID{UUID: common.NewUUIDv7()}

	created := createMember(t, clients, token, ledgersClients.CreateMemberRequest{
		MemberGroupUuid: first, FullName: " Nguyen Van An ", Nickname: new("An"),
	})
	require.Equal(t, http.StatusCreated, created.StatusCode(), "body: %s", string(created.Body))
	id := created.JSON201.MemberUuid

	want := storedMember{OrgID: orgID, GroupUUID: first, FullName: "Nguyen Van An", Nickname: new("An"), Active: true}
	require.Equal(t, want, readStoredMember(t, id))

	t.Run("update changes only the fields that are sent", func(t *testing.T) {
		steps := []struct {
			name   string
			body   string
			expect func()
		}{
			{"nothing sent", `{}`, func() {}},
			{"full name", `{"full_name":" Nguyen An "}`, func() { want.FullName = "Nguyen An" }},
			{"group", `{"member_group_uuid":"` + second.String() + `"}`, func() { want.GroupUUID = second }},
			{"null nickname is not a change", `{"nickname":null}`, func() {}},
			{"empty nickname removes it", `{"nickname":""}`, func() { want.Nickname = nil }},
		}
		for _, step := range steps {
			resp, err := clients.Ledgers.UpdateMemberWithBodyWithResponse(ctx, id, "application/json",
				strings.NewReader(step.body), utils.AuthEditorFn(token))
			require.NoError(t, err, step.name)
			require.Equal(t, http.StatusNoContent, resp.StatusCode(), "%s: %s", step.name, string(resp.Body))
			step.expect()
			require.Equal(t, want, readStoredMember(t, id), step.name)
		}
	})

	t.Run("a blank full name is rejected", func(t *testing.T) {
		resp := createMember(t, clients, token, ledgersClients.CreateMemberRequest{MemberGroupUuid: first, FullName: " "})
		requireSlug(t, resp.StatusCode(), resp.JSON400, resp.Body, http.StatusBadRequest, "invalid-member")
		assert.Equal(t, []string{"full-name-required"}, errorSlugs(resp.JSON400))

		updated := updateMember(t, clients, token, id, ledgersClients.UpdateMemberRequest{FullName: new(" ")})
		requireSlug(t, updated.StatusCode(), updated.JSON400, updated.Body, http.StatusBadRequest, "invalid-member")
		assert.Equal(t, []string{"full-name-required"}, errorSlugs(updated.JSON400))
	})

	t.Run("an unknown group and another org's group are rejected", func(t *testing.T) {
		before := readStoredMember(t, id)

		for _, group := range []models.MemberGroupUUID{unknown, foreign} {
			resp := createMember(t, clients, token, ledgersClients.CreateMemberRequest{MemberGroupUuid: group, FullName: "X"})
			requireSlug(t, resp.StatusCode(), resp.JSON400, resp.Body, http.StatusBadRequest, "member-group-not-found")

			updated := updateMember(t, clients, token, id, ledgersClients.UpdateMemberRequest{MemberGroupUuid: &group})
			requireSlug(t, updated.StatusCode(), updated.JSON400, updated.Body, http.StatusBadRequest, "member-group-not-found")
		}

		assert.Equal(t, before, readStoredMember(t, id))
	})

	t.Run("an unknown member and another org's member are not found", func(t *testing.T) {
		before := readStoredMember(t, id)
		body := ledgersClients.UpdateMemberRequest{FullName: new("X")}

		resp := updateMember(t, clients, token, models.MemberUUID{UUID: common.NewUUIDv7()}, body)
		requireSlug(t, resp.StatusCode(), resp.JSON404, resp.Body, http.StatusNotFound, "member-not-found")

		resp = updateMember(t, clients, otherToken, id, body)
		requireSlug(t, resp.StatusCode(), resp.JSON404, resp.Body, http.StatusNotFound, "member-not-found")
		assert.Equal(t, before, readStoredMember(t, id))
	})
}

func TestMembers_Permissions(t *testing.T) {
	t.Parallel()

	ctx := context.Background()
	clients := utils.NewTestClients(t)
	orgID := "org-" + common.NewUUIDv7().String()
	admin := newOrgUserToken(orgID)

	group := createMemberGroup(t, clients, admin, "Campus A")
	created := createMember(t, clients, admin, ledgersClients.CreateMemberRequest{MemberGroupUuid: group, FullName: "An"})
	require.Equal(t, http.StatusCreated, created.StatusCode(), "body: %s", string(created.Body))
	member := created.JSON201.MemberUuid

	// statuses calls the four endpoints with valid requests.
	statuses := func(t *testing.T, editors ...ledgersClients.RequestEditorFn) []int {
		t.Helper()

		groups, err := clients.Ledgers.CreateMemberGroupsWithResponse(ctx, ledgersClients.CreateMemberGroupsRequest{
			Groups: []ledgersClients.MemberGroupInput{{GroupType: models.MemberGroupTypeCampus, DisplayName: "X"}},
		}, editors...)
		require.NoError(t, err)
		groupUpdate, err := clients.Ledgers.UpdateMemberGroupWithResponse(ctx, group, ledgersClients.UpdateMemberGroupRequest{DisplayName: new("X")}, editors...)
		require.NoError(t, err)
		newMember, err := clients.Ledgers.CreateMemberWithResponse(ctx, ledgersClients.CreateMemberRequest{MemberGroupUuid: group, FullName: "X"}, editors...)
		require.NoError(t, err)
		memberUpdate, err := clients.Ledgers.UpdateMemberWithResponse(ctx, member, ledgersClients.UpdateMemberRequest{FullName: new("X")}, editors...)
		require.NoError(t, err)

		return []int{groups.StatusCode(), groupUpdate.StatusCode(), newMember.StatusCode(), memberUpdate.StatusCode()}
	}

	for _, role := range []shared.Role{shared.RoleOfficeAccountant, shared.RoleOfficeViewer} {
		t.Run(role.String()+" is forbidden", func(t *testing.T) {
			assert.Equal(t, []int{403, 403, 403, 403}, statuses(t, utils.AuthEditorFn(newOrgRoleToken(orgID, role))))
		})
	}

	t.Run("no token is unauthorized", func(t *testing.T) {
		assert.Equal(t, []int{401, 401, 401, 401}, statuses(t))
	})
}
