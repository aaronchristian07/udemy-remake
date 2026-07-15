package usecase

import (
	"context"
	"fmt"

	"github.com/acad600-tpa/web-ao-261/services/payment-service/internal/domain"
	"github.com/midtrans/midtrans-go"
	"github.com/midtrans/midtrans-go/snap"
)

type CheckoutUsecase interface {
	CreateCheckout(ctx context.Context, userID int64, req domain.CheckoutRequest) (domain.CheckoutResponse, error)
	GetTransactionStatus(ctx context.Context, callerUserID, transactionID int64) (domain.TransactionStatusResponse, error)
}

type ErrAlreadyOwned struct {
	CourseIDs []int64
}

func (e *ErrAlreadyOwned) Error() string {
	return fmt.Sprintf("already enrolled in courses: %v", e.CourseIDs)
}

type checkoutUsecase struct {
	txRepo       domain.TransactionRepository
	courseClient domain.CourseClient
	authClient   domain.AuthClient
	snapClient   snap.Client
}

func NewCheckoutUsecase(
	txRepo domain.TransactionRepository,
	courseClient domain.CourseClient,
	authClient domain.AuthClient,
	serverKey string,
	midtransEnv midtrans.EnvironmentType,
) CheckoutUsecase {
	var sc snap.Client
	sc.New(serverKey, midtransEnv)
	return &checkoutUsecase{
		txRepo:       txRepo,
		courseClient: courseClient,
		authClient:   authClient,
		snapClient:   sc,
	}
}
