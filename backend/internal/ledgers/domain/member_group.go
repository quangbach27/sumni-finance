package domain

import (
	"strings"

	common "github.com/quangbach27/golang-common"
)

// MemberGroup is a group (e.g. a campus) that members belong to.
type MemberGroup struct {
	uuid        MemberGroupUUID
	displayName string
}

// NewMemberGroup validates the fields and returns the group. Failures are collected.
func NewMemberGroup(uuid MemberGroupUUID, displayName string) (*MemberGroup, error) {
	var details []common.ErrorDetails

	add := func(slug, msg string) {
		details = append(details, common.ErrorDetails{EntityType: "member-group", ErrorSlug: slug, Message: msg})
	}

	displayName = strings.TrimSpace(displayName)

	if uuid.IsZero() {
		add("member-group-uuid-required", "member group uuid is required")
	}
	if displayName == "" {
		add("display-name-required", "display name is required")
	}

	if len(details) > 0 {
		return nil, common.NewInvalidInputError("invalid-member-group", "invalid member group").WithDetails(details)
	}

	return &MemberGroup{uuid: uuid, displayName: displayName}, nil
}

func (g *MemberGroup) UUID() MemberGroupUUID { return g.uuid }
func (g *MemberGroup) DisplayName() string   { return g.displayName }
