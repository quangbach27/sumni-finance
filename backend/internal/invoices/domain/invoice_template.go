package domain

import (
	common "github.com/quangbach27/golang-common"
	"github.com/shopspring/decimal"
)

type InvoiceTemplate struct {
	name            string
	estimatedAmount *decimal.Decimal
	fundsourceUUID  common.UUID
	categoryUUID    common.UUID
	tagID           []common.UUID
}
