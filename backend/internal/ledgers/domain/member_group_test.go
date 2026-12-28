package domain_test

import (
	"errors"
	"testing"

	common "github.com/quangbach27/golang-common"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"backend/internal/ledgers/domain"
)

// requireInvalid checks the error slug and returns the detail slugs.
func requireInvalid(t *testing.T, err error, slug string) []string {
	t.Helper()

	cerr, ok := errors.AsType[common.Error](err)
	require.True(t, ok, "expected a common.Error, got %v", err)
	require.Equal(t, slug, cerr.ErrorSlug)

	slugs := make([]string, 0, len(cerr.Details))
	for _, d := range cerr.Details {
		slugs = append(slugs, d.ErrorSlug)
	}

	return slugs
}

func TestNewMemberGroup(t *testing.T) {
	t.Parallel()

	id := domain.MemberGroupUUID{UUID: common.NewUUIDv7()}

	t.Run("valid, name is trimmed", func(t *testing.T) {
		t.Parallel()

		g, err := domain.NewMemberGroup(id, domain.MemberGroupTypeCampus, "  Campus A ")
		require.NoError(t, err)
		assert.Equal(t, id, g.UUID())
		assert.Equal(t, domain.MemberGroupTypeCampus, g.GroupType())
		assert.Equal(t, "Campus A", g.DisplayName())
	})

	t.Run("collects every failure", func(t *testing.T) {
		t.Parallel()

		g, err := domain.NewMemberGroup(domain.MemberGroupUUID{}, domain.MemberGroupType{}, "  ")
		assert.Nil(t, g)
		assert.Equal(t,
			[]string{"member-group-uuid-required", "group-type-required", "display-name-required"},
			requireInvalid(t, err, "invalid-member-group"),
		)
	})
}

func TestMemberGroupType_RejectsUnknownValue(t *testing.T) {
	t.Parallel()

	_, err := common.NewEnum[domain.MemberGroupType]("unknown")
	require.Error(t, err)
}
