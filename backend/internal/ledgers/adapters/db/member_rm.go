package db

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
	common "github.com/quangbach27/golang-common"

	"backend/internal/ledgers/adapters/db/dbmodels"
	"backend/internal/ledgers/apps/queries"
	"backend/internal/shared"
)

type MemberReadModel struct {
	db *pgxpool.Pool
}

var _ queries.MemberReadModel = (*MemberReadModel)(nil)

func NewMemberReadModel(db *pgxpool.Pool) (*MemberReadModel, error) {
	if db == nil {
		return nil, errors.New("db can't be nil")
	}

	return &MemberReadModel{db: db}, nil
}

func (r *MemberReadModel) ListMembers(
	ctx context.Context,
	orgID string,
	query queries.ListMembers,
) (shared.PagedResult[queries.Member], error) {
	var groupUUID *common.UUID
	if query.MemberGroupUUID != nil {
		groupUUID = &query.MemberGroupUUID.UUID
	}

	q := dbmodels.New(r.db)

	total, err := q.CountMembers(ctx, dbmodels.CountMembersParams{
		OrgID:           orgID,
		MemberGroupUuid: groupUUID,
		Active:          query.Active,
		Search:          query.Search,
	})
	if err != nil {
		return shared.PagedResult[queries.Member]{}, fmt.Errorf("count members: %w", err)
	}

	rows, err := q.ListMembers(ctx, dbmodels.ListMembersParams{
		OrgID:           orgID,
		MemberGroupUuid: groupUUID,
		Active:          query.Active,
		Search:          query.Search,
		PageLimit:       int32(query.Page.Limit()),
		PageOffset:      int32(query.Page.Offset()),
	})
	if err != nil {
		return shared.PagedResult[queries.Member]{}, fmt.Errorf("list members: %w", err)
	}

	items := make([]queries.Member, 0, len(rows))
	for _, row := range rows {
		items = append(items, queries.Member{
			UUID:     row.Uuid.String(),
			FullName: row.FullName,
			Nickname: row.Nickname,
			Active:   row.Active,
			Group: queries.MemberGroupRef{
				UUID:        row.MemberGroupUuid.String(),
				GroupType:   row.GroupType,
				DisplayName: row.GroupDisplayName,
			},
		})
	}

	return shared.NewPagedResult(items, query.Page, int(total)), nil
}

func (r *MemberReadModel) ListMemberGroups(ctx context.Context, orgID string) ([]queries.MemberGroup, error) {
	rows, err := dbmodels.New(r.db).ListMemberGroups(ctx, orgID)
	if err != nil {
		return nil, fmt.Errorf("list member groups: %w", err)
	}

	groups := make([]queries.MemberGroup, 0, len(rows))
	for _, row := range rows {
		groups = append(groups, queries.MemberGroup{
			UUID:             row.Uuid.String(),
			GroupType:        row.GroupType,
			DisplayName:      row.DisplayName,
			MemberCount:      int(row.MemberCount),
			TotalMemberCount: int(row.TotalMemberCount),
		})
	}

	return groups, nil
}
