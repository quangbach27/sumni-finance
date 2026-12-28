package db

import (
	"context"
	"errors"
	"fmt"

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
	err := commonDb.UpdateInReadCommittedTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		q := dbmodels.New(tx)

		for _, g := range groups {
			if err := q.CreateMemberGroup(ctx, dbmodels.CreateMemberGroupParams{
				OrgID:       orgID,
				Uuid:        g.UUID(),
				GroupType:   g.GroupType(),
				DisplayName: g.DisplayName(),
			}); err != nil {
				return err
			}
		}

		return nil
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

func (r *MemberRepo) CreateMember(ctx context.Context, orgID string, member *models.Member) error {
	err := commonDb.UpdateInReadCommittedTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		return dbmodels.New(tx).CreateMember(ctx, dbmodels.CreateMemberParams{
			OrgID:           orgID,
			Uuid:            member.UUID(),
			MemberGroupUuid: member.MemberGroupUUID(),
			FullName:        member.FullName(),
			Nickname:        member.Nickname(),
			Active:          member.IsActive(),
		})
	})
	if err != nil {
		return memberWriteError("create member", member.MemberGroupUUID(), err)
	}

	return nil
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

// memberWriteError maps a broken foreign key to a 400: the group is the only
// row a member references.
func memberWriteError(op string, groupUUID models.MemberGroupUUID, err error) error {
	if pgErr, ok := errors.AsType[*pgconn.PgError](err); ok && pgErr.Code == pgForeignKeyViolation {
		return common.NewInvalidInputError("member-group-not-found", "member group %s was not found", groupUUID.String())
	}

	return fmt.Errorf("%s: %w", op, err)
}
