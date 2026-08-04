package domain

import "context"

type TransactionRepository interface {
	Insert(ctx context.Context, tx Transaction) (Transaction, error)
	FindByID(ctx context.Context, id int64) (Transaction, error)
	FindByExternalID(ctx context.Context, externalID string) (Transaction, error)
	FindPendingByUserID(ctx context.Context, userID int64) (Transaction, error)
	ExpireByID(ctx context.Context, id int64) error
	GetStatus(ctx context.Context, id int64) (TransactionStatusResponse, error)
	MarkPaidAndCreditBalances(ctx context.Context, tx Transaction) error
}
