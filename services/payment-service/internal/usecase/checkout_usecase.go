package usecase

import (
	"context"
	"errors"
	"fmt"
	"sort"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
	"github.com/midtrans/midtrans-go"
	"github.com/midtrans/midtrans-go/snap"
	"gorm.io/gorm"
)

type CheckoutUsecase interface {
	CreateCheckout(ctx context.Context, userID int64, req domain.CheckoutRequest) (domain.CheckoutResponse, error)
	GetTransactionStatus(ctx context.Context, callerUserID, transactionID int64) (domain.TransactionStatusResponse, error)
}

const pendingCheckoutTTL = 24 * time.Hour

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
	snapClient snap.Client,
) CheckoutUsecase {
	return &checkoutUsecase{
		txRepo:       txRepo,
		courseClient: courseClient,
		authClient:   authClient,
		snapClient:   snapClient,
	}
}

func (u *checkoutUsecase) CreateCheckout(ctx context.Context, userID int64, req domain.CheckoutRequest) (domain.CheckoutResponse, error) {
	var alreadyOwned []int64
	for _, courseID := range req.CourseIDs {
		enrolled, err := u.courseClient.CheckEnrollment(ctx, userID, courseID)
		if err != nil {
			return domain.CheckoutResponse{}, err
		}
		if enrolled {
			alreadyOwned = append(alreadyOwned, courseID)
		}
	}
	if len(alreadyOwned) > 0 {
		return domain.CheckoutResponse{}, &ErrAlreadyOwned{CourseIDs: alreadyOwned}
	}

	resumed, ok, err := u.resumePendingCheckout(ctx, userID, req.CourseIDs)
	if err != nil {
		return domain.CheckoutResponse{}, err
	}
	if ok {
		return resumed, nil
	}

	summaries := make(map[int64]domain.CourseSummary, len(req.CourseIDs))
	for _, courseID := range req.CourseIDs {
		summary, err := u.courseClient.GetCourseSummary(ctx, courseID)
		if err != nil {
			return domain.CheckoutResponse{}, fmt.Errorf("course %d unavailable: %w", courseID, err)
		}
		summaries[courseID] = summary
	}

	student, err := u.authClient.FindUserByID(ctx, userID)
	if err != nil {
		return domain.CheckoutResponse{}, err
	}

	var totalAmount int64
	items := make([]domain.TransactionItem, len(req.CourseIDs))
	for i, courseID := range req.CourseIDs {
		s := summaries[courseID]
		items[i] = domain.TransactionItem{
			CourseID:        courseID,
			LecturerID:      s.LecturerID,
			Amount:          s.Price,
			StudentUsername: student.Username,
		}
		totalAmount += s.Price
	}

	externalID := fmt.Sprintf("esdemy-%d-%d", userID, time.Now().UnixMilli())

	snapReq := &snap.Request{
		TransactionDetails: midtrans.TransactionDetails{
			OrderID:  externalID,
			GrossAmt: totalAmount,
		},
	}
	snapResp, merr := u.snapClient.CreateTransaction(snapReq)
	if merr != nil && merr.Message != "" {
		return domain.CheckoutResponse{}, fmt.Errorf("midtrans: %s", merr.Message)
	}

	tx := domain.Transaction{
		UserID:      userID,
		Status:      "pending",
		TotalAmount: totalAmount,
		ExternalID:  externalID,
		SnapToken:   snapResp.Token,
		Items:       items,
	}

	created, err := u.txRepo.Insert(ctx, tx)
	if err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			existing, findErr := u.txRepo.FindPendingByUserID(ctx, userID)
			if findErr != nil {
				return domain.CheckoutResponse{}, err
			}
			return domain.CheckoutResponse{
				TransactionID: existing.ID,
				SnapToken:     existing.SnapToken,
			}, nil
		}
		return domain.CheckoutResponse{}, err
	}

	return domain.CheckoutResponse{
		TransactionID: created.ID,
		SnapToken:     snapResp.Token,
	}, nil
}

func (u *checkoutUsecase) GetTransactionStatus(ctx context.Context, callerUserID, transactionID int64) (domain.TransactionStatusResponse, error) {
	tx, err := u.txRepo.FindByID(ctx, transactionID)
	if err != nil {
		return domain.TransactionStatusResponse{}, err
	}
	if tx.UserID != callerUserID {
		return domain.TransactionStatusResponse{}, errors.New("forbidden")
	}

	items := make([]domain.TransactionItemDTO, len(tx.Items))
	for i, item := range tx.Items {
		items[i] = domain.TransactionItemDTO{
			CourseID: item.CourseID,
			Amount:   item.Amount,
		}
	}

	return domain.TransactionStatusResponse{
		Status: tx.Status,
		Items:  items,
	}, nil
}

func (u *checkoutUsecase) resumePendingCheckout(ctx context.Context, userID int64, courseIDs []int64) (domain.CheckoutResponse, bool, error) {
	existing, err := u.txRepo.FindPendingByUserID(ctx, userID)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return domain.CheckoutResponse{}, false, nil
		}
		return domain.CheckoutResponse{}, false, err
	}

	resumable := time.Since(existing.CreatedAt) <= pendingCheckoutTTL &&
		sameCourseSet(existing.CourseIDs(), courseIDs)
	if resumable {
		return domain.CheckoutResponse{
			TransactionID: existing.ID,
			SnapToken:     existing.SnapToken,
		}, true, nil
	}

	if err := u.txRepo.ExpireByID(ctx, existing.ID); err != nil {
		return domain.CheckoutResponse{}, false, err
	}
	return domain.CheckoutResponse{}, false, nil
}

func sameCourseSet(a, b []int64) bool {
	if len(a) != len(b) {
		return false
	}
	sa, sb := append([]int64(nil), a...), append([]int64(nil), b...)
	sort.Slice(sa, func(i, j int) bool { return sa[i] < sa[j] })
	sort.Slice(sb, func(i, j int) bool { return sb[i] < sb[j] })
	for i := range sa {
		if sa[i] != sb[i] {
			return false
		}
	}
	return true
}
