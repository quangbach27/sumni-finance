package domain

import (
	"fmt"
	"time"

	common "github.com/quangbach27/golang-common"
	"github.com/shopspring/decimal"
)

type InvoiceUUID struct {
	common.UUID
}

type Invoice struct {
	uuid InvoiceUUID

	ledgerPeriodUUID string
	name             string

	estimateAmount *decimal.Decimal
	actualAmount   *decimal.Decimal

	settledLedgerEntryUUID *string
	settledBy              *string
	settleAt               *time.Time
}

func (i *Invoice) IsIssued() bool {
	return i.actualAmount != nil
}

func (i *Invoice) IsSettled() bool {
	return i.settledLedgerEntryUUID != nil && i.settledBy != nil && i.settleAt != nil
}

func (i *Invoice) Settle(
	ledgerEntryUUID string,
	settledBy string,
) error {
	if !i.IsIssued() {
		return fmt.Errorf("can't settle invoice because invocie is not issue yet.")
	}

	i.settledLedgerEntryUUID = &ledgerEntryUUID
	i.settledBy = &settledBy
	i.settleAt = new(time.Now())

	return nil
}
