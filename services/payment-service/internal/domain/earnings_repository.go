package domain

import "context"

type EarningsRepository interface {
	GetSummary(ctx context.Context, lecturerID int64) (LecturerSummaryResponse, error)
	GetTransactions(ctx context.Context, lecturerID int64, filter EarningsFilter) (LecturerTransactionsResponse, error)
}
