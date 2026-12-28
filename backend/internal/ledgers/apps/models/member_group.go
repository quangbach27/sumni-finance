package models

import (
	"strings"

	common "github.com/quangbach27/golang-common"
)

// MemberGroupType is the kind of a member group. The database column is plain
// text, so this list is the only place that restricts the values.
type MemberGroupType struct {
	common.Enum[MemberGroupTypeValues]
}

type MemberGroupTypeValues string

// TODO: Write correct group types when receive the feedback from Pastor
// (also update the MemberGroupType enum in api/openapi/ledgers.yml).
func (v MemberGroupTypeValues) Values() []string {
	return []string{"campus", "department"}
}

var (
	MemberGroupTypeCampus     = common.MustEnum[MemberGroupType]("campus")
	MemberGroupTypeDepartment = common.MustEnum[MemberGroupType]("department")
)

type MemberGroupUUID struct {
	common.UUID
}

// MemberGroup is a group (e.g. a campus) that members belong to.
type MemberGroup struct {
	uuid        MemberGroupUUID
	groupType   MemberGroupType
	displayName string
}

// NewMemberGroup validates the fields and returns the group. Failures are collected.
func NewMemberGroup(uuid MemberGroupUUID, groupType MemberGroupType, displayName string) (*MemberGroup, error) {
	var details []common.ErrorDetails

	add := func(slug, msg string) {
		details = append(details, common.ErrorDetails{EntityType: "member-group", ErrorSlug: slug, Message: msg})
	}

	displayName = strings.TrimSpace(displayName)

	if uuid.IsZero() {
		add("member-group-uuid-required", "member group uuid is required")
	}
	if groupType.IsZero() {
		add("group-type-required", "group type is required")
	}
	if displayName == "" {
		add("display-name-required", "display name is required")
	}

	if len(details) > 0 {
		return nil, common.NewInvalidInputError("invalid-member-group", "invalid member group").WithDetails(details)
	}

	return &MemberGroup{uuid: uuid, groupType: groupType, displayName: displayName}, nil
}

func (g *MemberGroup) UUID() MemberGroupUUID      { return g.uuid }
func (g *MemberGroup) GroupType() MemberGroupType { return g.groupType }
func (g *MemberGroup) DisplayName() string        { return g.displayName }
