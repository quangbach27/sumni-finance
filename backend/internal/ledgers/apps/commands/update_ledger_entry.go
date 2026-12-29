package commands

import (
	"context"

	common "github.com/quangbach27/golang-common"
	"github.com/quangbach27/golang-common/http/auth"
	"github.com/quangbach27/golang-common/log"

	"backend/internal/authorization/ports/module/client"
	"backend/internal/ledgers/domain"
	"backend/internal/shared"
)

type UpdateLedgerEntry struct {
	Session         *auth.Session
	LedgerEntryUUID domain.LedgerEntryUUID
	Description     string
	// CategoryUUID is the most specific category: the tag (sub-category) when
	// one is chosen.
	CategoryUUID domain.CategoryUUID
	MemberUUID   *domain.MemberUUID // nil removes the member
}

// UpdateLedgerEntry changes the description, category and member of a posted, normal
// entry while its period is open. Amount, fund source and date never change.
func (h *Handlers) UpdateLedgerEntry(ctx context.Context, cmd UpdateLedgerEntry) error {
	if cmd.LedgerEntryUUID.IsZero() {
		return common.NewInvalidInputError("ledger-entry-required", "ledger entry is required")
	}

	// The fund source is only known once the entry is loaded, so authorize in two
	// steps: read (every role) for the identity, then update scoped to the entry's
	// fund source, so an accountant granted that fund source can edit its entries.
	principal, err := h.modules.Authorize(ctx, client.AuthorizeRequest{
		Session:  cmd.Session,
		Resource: shared.ResourceLedgerEntry,
		Action:   shared.ActionRead,
	})
	if err != nil {
		return err
	}

	updateFn := func(ctx context.Context, entry *domain.LedgerEntry, period *domain.LedgerPeriod) error {
		scope, err := shared.NewResourceScope(shared.ResourceFundSource, entry.FundSourceUUID().String())
		if err != nil {
			return err
		}

		if _, err := h.modules.Authorize(ctx, client.AuthorizeRequest{
			Session:  cmd.Session,
			Resource: shared.ResourceLedgerEntry,
			Action:   shared.ActionUpdate,
			Scope:    &scope,
		}); err != nil {
			return err
		}

		if !period.CanPostEntries() {
			return common.NewConflictError("period-not-open", "ledger period %s does not accept changes", period.UUID().String())
		}

		return entry.Edit(cmd.Description, cmd.CategoryUUID, cmd.MemberUUID)
	}

	if err := h.periodRepo.UpdateJournalEntry(ctx, principal.OrgID, cmd.LedgerEntryUUID, updateFn); err != nil {
		return err
	}

	log.FromContext(ctx).With("entryUUID", cmd.LedgerEntryUUID.String()).Info("ledger entry updated")

	return nil
}
