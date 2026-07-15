package usecase

import (
	"context"

	"github.com/acad600-tpa/web-ao-261/services/payment-service/internal/domain"
)

type EarningsUsecase interface {
	GetSummary(ctx context.Context, lecturerID int64) (domain.LecturerSummaryResponse, error)
	GetTransactions(ctx context.Context, lecturerID int64, filter domain.EarningsFilter) (domain.LecturerTransactionsResponse, error)
	Withdraw(ctx context.Context, lecturerID int64, req domain.WithdrawRequest) (domain.WithdrawResponse, error)
}

type earningsUsecase struct {
	earningsRepo   domain.EarningsRepository
	withdrawalRepo domain.WithdrawalRepository
	balanceRepo    domain.LecturerBalanceRepository
}

func NewEarningsUsecase(
	earningsRepo domain.EarningsRepository,
	withdrawalRepo domain.WithdrawalRepository,
	balanceRepo domain.LecturerBalanceRepository,
) EarningsUsecase {
	return &earningsUsecase{
		earningsRepo:   earningsRepo,
		withdrawalRepo: withdrawalRepo,
		balanceRepo:    balanceRepo,
	}
}
