package usecase

import (
	"context"
	"errors"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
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

func (u *cartUsecase) GetCart(ctx context.Context, userID int64) (domain.CartResponse, error) {
	items, err := u.cartRepo.FindByUserID(ctx, userID)
	if err != nil {
		return domain.CartResponse{}, err
	}

	dtos := make([]domain.CartItemDTO, len(items))
	var total int64
	for i, item := range items {
		dtos[i] = domain.CartItemDTO{
			CourseID:     item.CourseID,
			Title:        item.Title,
			ThumbnailURL: item.ThumbnailURL,
			Price:        item.Price,
		}
		total += item.Price
	}

	return domain.CartResponse{Items: dtos, Total: total}, nil
}

func (u *cartUsecase) AddItem(ctx context.Context, userID int64, req domain.AddToCartRequest) error {
	enrolled, err := u.courseClient.CheckEnrollment(ctx, userID, req.CourseID)
	if err != nil {
		return err
	}
	if enrolled {
		return errors.New("already enrolled in this course")
	}

	summary, err := u.courseClient.GetCourseSummary(ctx, req.CourseID)
	if err != nil {
		return err
	}

	return u.cartRepo.Upsert(ctx, domain.CartItem{
		UserID:       userID,
		CourseID:     req.CourseID,
		Title:        summary.Title,
		ThumbnailURL: summary.ThumbnailURL,
		Price:        summary.Price,
	})
}

func (u *cartUsecase) RemoveItem(ctx context.Context, userID, courseID int64) error {
	return u.cartRepo.DeleteItem(ctx, userID, courseID)
}
