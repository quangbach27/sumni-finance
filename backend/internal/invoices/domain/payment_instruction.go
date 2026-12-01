package domain

import common "github.com/quangbach27/golang-common"

type PaymentInstructionUUID struct {
	common.UUID
}

type PaymentInstruction struct {
	uuid PaymentInstructionUUID
}
