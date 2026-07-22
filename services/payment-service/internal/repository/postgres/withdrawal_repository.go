package postgres

import (
	"context"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
	"gorm.io/gorm"
)

type withdrawalRepository struct {
	db *gorm.DB
}

func NewWithdrawalRepository(db *gorm.DB) domain.WithdrawalRepository {
	return &withdrawalRepository{db: db}
}

func (r *withdrawalRepository) Insert(ctx context.Context, w domain.Withdrawal) (domain.Withdrawal, error) {
	if err := r.db.WithContext(ctx).Create(&w).Error; err != nil {
		return domain.Withdrawal{}, err
	}
	return w, nil
}

func (r *withdrawalRepository) SumByLecturerID(ctx context.Context, lecturerID int64) (int64, error) {
	var total int64
	if err := r.db.WithContext(ctx).
		Model(&domain.Withdrawal{}).
		Where("lecturer_id = ?", lecturerID).
		Select("COALESCE(SUM(amount), 0)").
		Scan(&total).Error; err != nil {
		return 0, err
	}
	return total, nil
}
