package usecase

import (
	"context"
	"fmt"
	"log/slog"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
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

func (u *webhookUsecase) FulfillTransaction(ctx context.Context, externalOrderID string) error {
	tx, err := u.txRepo.FindByExternalID(ctx, externalOrderID)
	if err != nil {
		u.logger.Error("FulfillTransaction: FindByExternalID failed", "order_id", externalOrderID, "err", err)
		return err
	}

	if tx.Status == "paid" {
		return nil
	}

	if err := u.txRepo.MarkPaidAndCreditBalances(ctx, tx); err != nil {
		u.logger.Error("FulfillTransaction: MarkPaidAndCreditBalances failed", "transaction_id", tx.ID, "err", err)
		return err
	}

	for _, item := range tx.Items {
		enrollmentID, err := u.courseClient.GrantEnrollment(ctx, tx.UserID, item.CourseID, fmt.Sprintf("%d", tx.ID))
		if err != nil {
			u.logger.Error("FulfillTransaction: GrantEnrollment failed",
				"transaction_id", tx.ID,
				"course_id", item.CourseID,
				"err", err,
			)
			continue
		}
		u.logger.Info("FulfillTransaction: enrollment granted",
			"enrollment_id", enrollmentID,
			"course_id", item.CourseID,
		)
	}

	if err := u.cartRepo.DeleteByUserAndCourses(ctx, tx.UserID, tx.CourseIDs()); err != nil {
		u.logger.Error("FulfillTransaction: cart cleanup failed", "user_id", tx.UserID, "err", err)
	}

	return nil
}
