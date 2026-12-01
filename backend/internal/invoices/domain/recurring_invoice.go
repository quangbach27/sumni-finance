package domain

import (
	"errors"

	common "github.com/quangbach27/golang-common"
)

type RecurringInvoiceStatus struct {
	common.Enum[RecurringInvoiceStatusValues]
}

type RecurringInvoiceStatusValues string

func (v RecurringInvoiceStatusValues) Values() []string {
	return []string{"active", "paused", "ended"}
}

var (
	RecurringInvoiceStatusActive = common.MustEnum[RecurringInvoiceStatus]("active")
	RecurringInvoiceStatusPaused = common.MustEnum[RecurringInvoiceStatus]("paused")
	RecurringInvoiceStatusEnded  = common.MustEnum[RecurringInvoiceStatus]("ended")
)

type RecurringInvoiceUUID struct {
	common.UUID
}

type RecurringInvoice struct {
	uuid   RecurringInvoiceUUID
	status RecurringInvoiceStatus
}

func NewRecurringInvoice() (*RecurringInvoice, error) {
	return &RecurringInvoice{
		uuid:   RecurringInvoiceUUID{common.NewUUIDv7()},
		status: RecurringInvoiceStatusActive,
	}, nil
}

func (ri *RecurringInvoice) IsActive() bool {
	return RecurringInvoiceStatusActive.Equal(ri.status.Enum)
}

func (ri *RecurringInvoice) OpenInvoice() (*Invoice, error) {
	if !ri.IsActive() {
		return nil, errors.New("can not open invoice because recurring invoice not active")
	}
	return nil, nil
}
