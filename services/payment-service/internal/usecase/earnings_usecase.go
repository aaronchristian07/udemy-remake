package usecase

import (
	"context"
	"errors"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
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

func (u *earningsUsecase) GetSummary(ctx context.Context, lecturerID int64) (domain.LecturerSummaryResponse, error) {
	return u.earningsRepo.GetSummary(ctx, lecturerID)
}

func (u *earningsUsecase) GetTransactions(ctx context.Context, lecturerID int64, filter domain.EarningsFilter) (domain.LecturerTransactionsResponse, error) {
	return u.earningsRepo.GetTransactions(ctx, lecturerID, filter)
}

func (u *earningsUsecase) Withdraw(ctx context.Context, lecturerID int64, req domain.WithdrawRequest) (domain.WithdrawResponse, error) {
	summary, err := u.earningsRepo.GetSummary(ctx, lecturerID)
	if err != nil {
		return domain.WithdrawResponse{}, err
	}
	if req.Amount > summary.AvailableBalance {
		return domain.WithdrawResponse{}, errors.New("withdrawal amount exceeds available balance")
	}

	debited, err := u.balanceRepo.Debit(ctx, lecturerID, req.Amount)
	if err != nil {
		return domain.WithdrawResponse{}, err
	}
	if !debited {
		return domain.WithdrawResponse{}, errors.New("withdrawal amount exceeds available balance")
	}

	if _, err = u.withdrawalRepo.Insert(ctx, domain.Withdrawal{
		LecturerID: lecturerID,
		Amount:     req.Amount,
		Status:     "completed",
	}); err != nil {
		return domain.WithdrawResponse{}, err
	}

	return domain.WithdrawResponse{
		TotalWithdrawn:   summary.TotalWithdrawn + req.Amount,
		AvailableBalance: summary.AvailableBalance - req.Amount,
	}, nil
}
