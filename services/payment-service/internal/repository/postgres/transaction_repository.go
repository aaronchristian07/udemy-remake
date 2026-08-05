package postgres

import (
	"context"
	"errors"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
	"gorm.io/gorm"
)

type transactionRepository struct {
	db *gorm.DB
}

func NewTransactionRepository(db *gorm.DB) domain.TransactionRepository {
	return &transactionRepository{db: db}
}

func (r *transactionRepository) Insert(ctx context.Context, tx domain.Transaction) (domain.Transaction, error) {
	if err := r.db.WithContext(ctx).Create(&tx).Error; err != nil {
		return domain.Transaction{}, err
	}
	return tx, nil
}

func (r *transactionRepository) FindByID(ctx context.Context, id int64) (domain.Transaction, error) {
	var tx domain.Transaction
	if err := r.db.WithContext(ctx).
		Preload("Items").
		First(&tx, id).Error; err != nil {
		return domain.Transaction{}, err
	}
	return tx, nil
}

func (r *transactionRepository) FindByExternalID(ctx context.Context, externalID string) (domain.Transaction, error) {
	var tx domain.Transaction
	if err := r.db.WithContext(ctx).
		Preload("Items").
		Where("external_id = ?", externalID).
		First(&tx).Error; err != nil {
		return domain.Transaction{}, err
	}
	return tx, nil
}

func (r *transactionRepository) FindPendingByUserID(ctx context.Context, userID int64) (domain.Transaction, error) {
	var tx domain.Transaction
	if err := r.db.WithContext(ctx).
		Preload("Items").
		Where("user_id = ? AND status = ?", userID, "pending").
		Order("created_at DESC").
		First(&tx).Error; err != nil {
		return domain.Transaction{}, err
	}
	return tx, nil
}

func (r *transactionRepository) ExpireByID(ctx context.Context, id int64) error {
	return r.db.WithContext(ctx).
		Model(&domain.Transaction{}).
		Where("id = ? AND status = ?", id, "pending").
		Update("status", "expired").Error
}

func (r *transactionRepository) GetStatus(ctx context.Context, id int64) (domain.TransactionStatusResponse, error) {
	tx, err := r.FindByID(ctx, id)
	if err != nil {
		return domain.TransactionStatusResponse{}, err
	}

	items := make([]domain.TransactionItemDTO, len(tx.Items))
	for i, item := range tx.Items {
		items[i] = domain.TransactionItemDTO{
			CourseID: item.CourseID,
			Amount:   item.Amount,
		}
	}
	return domain.TransactionStatusResponse{Status: tx.Status, Items: items}, nil
}

func (r *transactionRepository) MarkPaidAndCreditBalances(ctx context.Context, tx domain.Transaction) error {
	return r.db.WithContext(ctx).Transaction(func(dbTx *gorm.DB) error {
		result := dbTx.Model(&domain.Transaction{}).
			Where("id = ? AND status = ?", tx.ID, "pending").
			Update("status", "paid")
		if result.Error != nil {
			return result.Error
		}
		if result.RowsAffected == 0 {
			return nil
		}

		for _, item := range tx.Items {
			if err := dbTx.Exec(`
				INSERT INTO lecturer_balances (lecturer_id, balance)
				VALUES (?, ?)
				ON CONFLICT (lecturer_id) DO UPDATE
				SET balance = lecturer_balances.balance + EXCLUDED.balance`,
				item.LecturerID, item.Amount,
			).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

var _ = errors.As
