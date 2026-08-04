package postgres

import (
	"context"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
	"gorm.io/gorm"
)

type lecturerBalanceRepository struct {
	db *gorm.DB
}

func NewLecturerBalanceRepository(db *gorm.DB) domain.LecturerBalanceRepository {
	return &lecturerBalanceRepository{db: db}
}

func (r *lecturerBalanceRepository) FindByLecturerID(ctx context.Context, lecturerID int64) (domain.LecturerBalance, error) {
	var lb domain.LecturerBalance
	err := r.db.WithContext(ctx).
		Where("lecturer_id = ?", lecturerID).
		First(&lb).Error
	if err != nil {
		return domain.LecturerBalance{LecturerID: lecturerID, Balance: 0}, nil
	}
	return lb, nil
}

func (r *lecturerBalanceRepository) Credit(ctx context.Context, lecturerID, amount int64) error {
	return r.db.WithContext(ctx).Exec(`
		INSERT INTO lecturer_balances (lecturer_id, balance)
		VALUES (?, ?)
		ON CONFLICT (lecturer_id) DO UPDATE
		SET balance = lecturer_balances.balance + EXCLUDED.balance`,
		lecturerID, amount,
	).Error
}

func (r *lecturerBalanceRepository) Debit(ctx context.Context, lecturerID, amount int64) (bool, error) {
	result := r.db.WithContext(ctx).Exec(`
		UPDATE lecturer_balances
		SET balance = balance - ?
		WHERE lecturer_id = ? AND balance >= ?`,
		amount, lecturerID, amount,
	)
	if result.Error != nil {
		return false, result.Error
	}
	return result.RowsAffected > 0, nil
}
