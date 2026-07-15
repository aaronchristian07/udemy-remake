package usecase

import (
	"context"
	"log/slog"

	"github.com/acad600-tpa/web-ao-261/services/payment-service/internal/domain"
)

type WebhookUsecase interface {
	FulfillTransaction(ctx context.Context, externalOrderID string) error
}

type webhookUsecase struct {
	txRepo       domain.TransactionRepository
	cartRepo     domain.CartRepository
	courseClient domain.CourseClient
	logger       *slog.Logger
}

func NewWebhookUsecase(
	txRepo domain.TransactionRepository,
	cartRepo domain.CartRepository,
	courseClient domain.CourseClient,
	logger *slog.Logger,
) WebhookUsecase {
	return &webhookUsecase{
		txRepo:       txRepo,
		cartRepo:     cartRepo,
		courseClient: courseClient,
		logger:       logger,
	}
}
