package domain_test

import (
	"testing"

	common "github.com/quangbach27/golang-common"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"backend/internal/ledgers/domain"
)

func TestNewMember(t *testing.T) {
	t.Parallel()

	id := domain.MemberUUID{UUID: common.NewUUIDv7()}
	groupID := domain.MemberGroupUUID{UUID: common.NewUUIDv7()}

	nicknames := []struct {
		name string
		in   *string
		want *string
	}{
		{"no nickname", nil, nil},
		{"blank nickname becomes nil", new("  "), nil},
		{"nickname is trimmed", new(" An "), new("An")},
	}
	for _, tc := range nicknames {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()

			m, err := domain.NewMember(id, groupID, " Nguyen Van An ", tc.in)
			require.NoError(t, err)
			assert.Equal(t, id, m.UUID())
			assert.Equal(t, groupID, m.MemberGroupUUID())
			assert.Equal(t, "Nguyen Van An", m.FullName())
			assert.Equal(t, tc.want, m.Nickname())
			assert.True(t, m.IsActive())
		})
	}

	t.Run("collects every failure", func(t *testing.T) {
		t.Parallel()

		m, err := domain.NewMember(domain.MemberUUID{}, domain.MemberGroupUUID{}, "  ", nil)
		assert.Nil(t, m)
		assert.Equal(t,
			[]string{"member-uuid-required", "member-group-required", "full-name-required"},
			slugs(t, err),
		)
	})
}
