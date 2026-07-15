package domain

import "context"

type WithdrawalRepository interface {
	Insert(ctx context.Context, w Withdrawal) (Withdrawal, error)
	SumByLecturerID(ctx context.Context, lecturerID int64) (int64, error)
}
