package db

import (
	"context"
	"errors"
	"fmt"
	"slices"
	"strconv"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
	common "github.com/quangbach27/golang-common"
	commonDb "github.com/quangbach27/golang-common/db"

	"backend/internal/ledgers/adapters/db/dbmodels"
	"backend/internal/ledgers/apps/models"
)

const pgForeignKeyViolation = "23503"

type MemberRepo struct {
	db *pgxpool.Pool
}

var _ models.MemberRepository = (*MemberRepo)(nil)

func NewMemberRepository(db *pgxpool.Pool) (*MemberRepo, error) {
	if db == nil {
		return nil, errors.New("db can't be nil")
	}

	return &MemberRepo{db: db}, nil
}

func (r *MemberRepo) CreateMemberGroups(ctx context.Context, orgID string, groups []*models.MemberGroup) error {
	params := make([]dbmodels.InsertMemberGroupsParams, 0, len(groups))
	for _, g := range groups {
		params = append(params, dbmodels.InsertMemberGroupsParams{
			OrgID:       orgID,
			Uuid:        g.UUID(),
			GroupType:   g.GroupType(),
			DisplayName: g.DisplayName(),
		})
	}

	err := commonDb.UpdateInReadCommittedTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		_, err := dbmodels.New(tx).InsertMemberGroups(ctx, params)

		return err
	})
	if err != nil {
		return fmt.Errorf("create member groups: %w", err)
	}

	return nil
}

func (r *MemberRepo) UpdateMemberGroup(
	ctx context.Context,
	orgID string,
	groupUUID models.MemberGroupUUID,
	update models.MemberGroupUpdate,
) error {
	params := dbmodels.UpdateMemberGroupParams{
		OrgID:       orgID,
		Uuid:        groupUUID,
		DisplayName: update.DisplayName,
	}
	if update.GroupType != nil {
		params.GroupType = new(update.GroupType.String())
	}

	var affected int64

	err := commonDb.UpdateInReadCommittedTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		var err error
		affected, err = dbmodels.New(tx).UpdateMemberGroup(ctx, params)

		return err
	})
	if err != nil {
		return fmt.Errorf("update member group: %w", err)
	}

	if affected == 0 {
		return common.NewNotFoundError("member-group-not-found", "member group %s was not found", groupUUID.String())
	}

	return nil
}

func (r *MemberRepo) CreateMembers(ctx context.Context, orgID string, members []*models.Member) error {
	params := make([]dbmodels.InsertMembersParams, 0, len(members))
	for _, m := range members {
		params = append(params, dbmodels.InsertMembersParams{
			OrgID:           orgID,
			Uuid:            m.UUID(),
			MemberGroupUuid: m.MemberGroupUUID(),
			FullName:        m.FullName(),
			Nickname:        m.Nickname(),
			Active:          m.IsActive(),
		})
	}

	err := commonDb.UpdateInReadCommittedTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		_, err := dbmodels.New(tx).InsertMembers(ctx, params)

		return err
	})
	if isForeignKeyViolation(err) {
		return r.missingGroupsError(ctx, orgID, members)
	}
	if err != nil {
		return fmt.Errorf("create members: %w", err)
	}

	return nil
}

// missingGroupsError builds the 400 for a batch that was rejected because of a
// missing group. COPY does not tell which rows failed, so the groups are looked up;
// each member without one gets a detail with its index.
func (r *MemberRepo) missingGroupsError(ctx context.Context, orgID string, members []*models.Member) error {
	groupUUIDs := make([]common.UUID, 0, len(members))
	for _, m := range members {
		groupUUIDs = append(groupUUIDs, m.MemberGroupUUID().UUID)
	}

	found, err := dbmodels.New(r.db).ListMemberGroupUUIDs(ctx, dbmodels.ListMemberGroupUUIDsParams{
		OrgID: orgID,
		Uuids: groupUUIDs,
	})
	if err != nil {
		return fmt.Errorf("find missing member groups: %w", err)
	}

	var details []common.ErrorDetails

	for i, m := range members {
		if slices.Contains(found, m.MemberGroupUUID()) {
			continue
		}

		details = append(details, common.ErrorDetails{
			EntityType: "member",
			EntityID:   strconv.Itoa(i),
			ErrorSlug:  "member-group-not-found",
			Message:    "member group was not found",
		})
	}

	return common.NewInvalidInputError("member-group-not-found", "member group was not found").WithDetails(details)
}

func (r *MemberRepo) UpdateMember(
	ctx context.Context,
	orgID string,
	memberUUID models.MemberUUID,
	update models.MemberUpdate,
) error {
	params := dbmodels.UpdateMemberParams{
		OrgID:    orgID,
		Uuid:     memberUUID,
		FullName: update.FullName,
		Nickname: update.Nickname,
		Active:   update.Active,
	}

	var groupUUID models.MemberGroupUUID
	if update.MemberGroupUUID != nil {
		groupUUID = *update.MemberGroupUUID
		params.MemberGroupUuid = &groupUUID.UUID
	}

	var affected int64

	err := commonDb.UpdateInReadCommittedTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		var err error
		affected, err = dbmodels.New(tx).UpdateMember(ctx, params)

		return err
	})
	if err != nil {
		return memberWriteError("update member", groupUUID, err)
	}

	if affected == 0 {
		return common.NewNotFoundError("member-not-found", "member %s was not found", memberUUID.String())
	}

	return nil
}

func isForeignKeyViolation(err error) bool {
	pgErr, ok := errors.AsType[*pgconn.PgError](err)

	return ok && pgErr.Code == pgForeignKeyViolation
}

// memberWriteError maps a broken foreign key to a 400: the group is the only
// row a member references.
func memberWriteError(op string, groupUUID models.MemberGroupUUID, err error) error {
	if isForeignKeyViolation(err) {
		return common.NewInvalidInputError("member-group-not-found", "member group %s was not found", groupUUID.String())
	}

	return fmt.Errorf("%s: %w", op, err)
}
