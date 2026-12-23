package models

import (
	"time"

	"backend/internal/authorization/domain"
	"backend/internal/shared"
)

type ListGrantsQuery struct {
	OrgID string
	// UserID, Resource and Scope are optional filters; empty means no filter.
	UserID   string
	Resource string
	// Scope keeps only the grants scoped exactly to it ("resource/id").
	Scope string
}

// GrantView is the read model of an access grant.
type GrantView struct {
	UUID      domain.AccessGrantUUID
	UserID    string
	Resource  shared.Resource
	Actions   []shared.Action
	Scope     *shared.ResourceScope
	GrantedBy string
	CreatedAt time.Time
	UpdatedAt time.Time
}
