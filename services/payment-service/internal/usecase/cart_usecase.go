package usecase

import (
	"context"

	"github.com/acad600-tpa/web-ao-261/services/payment-service/internal/domain"
)

type CartUsecase interface {
	GetCart(ctx context.Context, userID int64) (domain.CartResponse, error)
	AddItem(ctx context.Context, userID int64, req domain.AddToCartRequest) error
	RemoveItem(ctx context.Context, userID, courseID int64) error
}

type cartUsecase struct {
	cartRepo     domain.CartRepository
	courseClient domain.CourseClient
}

func NewCartUsecase(cartRepo domain.CartRepository, courseClient domain.CourseClient) CartUsecase {
	return &cartUsecase{
		cartRepo:     cartRepo,
		courseClient: courseClient,
	}
}
