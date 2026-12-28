package models

import "context"

// MemberRepository saves members and their groups. Everything is limited to the
// given org: a group or member of another org counts as not found.
type MemberRepository interface {
	// CreateMemberGroups inserts the groups in one transaction.
	CreateMemberGroups(ctx context.Context, orgID string, groups []*MemberGroup) error
	// UpdateMemberGroup changes the fields that are set; 404 when the group does
	// not exist.
	UpdateMemberGroup(ctx context.Context, orgID string, groupUUID MemberGroupUUID, update MemberGroupUpdate) error
	// CreateMembers inserts the members in one transaction; 400 when a group does
	// not exist, with one detail per affected member (EntityID is its index).
	CreateMembers(ctx context.Context, orgID string, members []*Member) error
	// UpdateMember changes the fields that are set; 404 when the member does not
	// exist, 400 when its new group does not.
	UpdateMember(ctx context.Context, orgID string, memberUUID MemberUUID, update MemberUpdate) error
}

// MemberGroupUpdate holds the new values of a group; a nil field is unchanged.
type MemberGroupUpdate struct {
	GroupType   *MemberGroupType
	DisplayName *string
}

// MemberUpdate holds the new values of a member; a nil field is unchanged.
type MemberUpdate struct {
	MemberGroupUUID *MemberGroupUUID
	FullName        *string
	Nickname        *string // empty clears it
	Active          *bool
}
