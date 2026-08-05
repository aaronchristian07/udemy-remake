package domain

import "context"

type LecturerBalanceRepository interface {
	FindByLecturerID(ctx context.Context, lecturerID int64) (LecturerBalance, error)
	Credit(ctx context.Context, lecturerID, amount int64) error
	Debit(ctx context.Context, lecturerID, amount int64) (bool, error)
}
