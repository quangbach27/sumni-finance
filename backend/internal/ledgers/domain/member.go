package domain

import (
	"strings"

	common "github.com/quangbach27/golang-common"
)

type MemberUUID struct {
	common.UUID
}

// MemberGroupUUID identifies a member group. The group itself is MemberGroup.
type MemberGroupUUID struct {
	common.UUID
}

// Member is a person who belongs to exactly one member group.
type Member struct {
	uuid            MemberUUID
	memberGroupUUID MemberGroupUUID
	fullName        string
	nickname        *string
	active          bool
}

// NewMember validates the fields and returns an active member. Failures are
// collected. A blank nickname becomes nil.
func NewMember(uuid MemberUUID, memberGroupUUID MemberGroupUUID, fullName string, nickname *string) (*Member, error) {
	var details []common.ErrorDetails

	add := func(slug, msg string) {
		details = append(details, common.ErrorDetails{EntityType: "member", ErrorSlug: slug, Message: msg})
	}

	fullName = strings.TrimSpace(fullName)

	if uuid.IsZero() {
		add("member-uuid-required", "member uuid is required")
	}
	if memberGroupUUID.IsZero() {
		add("member-group-required", "member group is required")
	}
	if fullName == "" {
		add("full-name-required", "full name is required")
	}

	if len(details) > 0 {
		return nil, common.NewInvalidInputError("invalid-member", "invalid member").WithDetails(details)
	}

	return &Member{
		uuid:            uuid,
		memberGroupUUID: memberGroupUUID,
		fullName:        fullName,
		nickname:        trimNickname(nickname),
		active:          true,
	}, nil
}

func (m *Member) UUID() MemberUUID                 { return m.uuid }
func (m *Member) MemberGroupUUID() MemberGroupUUID { return m.memberGroupUUID }
func (m *Member) FullName() string                 { return m.fullName }
func (m *Member) Nickname() *string                { return m.nickname }

// IsActive reports whether the member is still active.
func (m *Member) IsActive() bool { return m.active }

// trimNickname turns a blank nickname into nil.
func trimNickname(nickname *string) *string {
	if nickname == nil {
		return nil
	}

	trimmed := strings.TrimSpace(*nickname)
	if trimmed == "" {
		return nil
	}

	return &trimmed
}
