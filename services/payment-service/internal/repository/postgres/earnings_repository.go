package postgres

import (
	"context"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
	"gorm.io/gorm"
)

type earningsRepository struct {
	db *gorm.DB
}

func NewEarningsRepository(db *gorm.DB) domain.EarningsRepository {
	return &earningsRepository{db: db}
}

func (r *earningsRepository) GetSummary(ctx context.Context, lecturerID int64) (domain.LecturerSummaryResponse, error) {
	type summaryRow struct {
		TotalEarnings    int64
		TotalEnrollments int64
		AvailableBalance int64
	}
	var row summaryRow
	if err := r.db.WithContext(ctx).Raw(`
		SELECT
		    COALESCE(SUM(ti.amount), 0) AS total_earnings,
		    COUNT(ti.id)                AS total_enrollments,
		    COALESCE(lb.balance, 0)     AS available_balance
		FROM transaction_items ti
		JOIN transactions t ON t.id = ti.transaction_id
		LEFT JOIN lecturer_balances lb ON lb.lecturer_id = ?
		WHERE ti.lecturer_id = ?
		  AND t.status = 'paid'`,
		lecturerID, lecturerID,
	).Scan(&row).Error; err != nil {
		return domain.LecturerSummaryResponse{}, err
	}

	var totalWithdrawn int64
	if err := r.db.WithContext(ctx).
		Model(&domain.Withdrawal{}).
		Where("lecturer_id = ?", lecturerID).
		Select("COALESCE(SUM(amount), 0)").
		Scan(&totalWithdrawn).Error; err != nil {
		return domain.LecturerSummaryResponse{}, err
	}

	return domain.LecturerSummaryResponse{
		TotalEarnings:    row.TotalEarnings,
		TotalEnrollments: row.TotalEnrollments,
		TotalWithdrawn:   totalWithdrawn,
		AvailableBalance: row.AvailableBalance,
	}, nil
}

func (r *earningsRepository) GetTransactions(ctx context.Context, lecturerID int64, filter domain.EarningsFilter) (domain.LecturerTransactionsResponse, error) {
	type txRow struct {
		TransactionID int64
		StudentName   string
		CreatedAt     time.Time
		Amount        int64
	}

	query := r.db.WithContext(ctx).
		Table("transaction_items ti").
		Select("ti.transaction_id, ti.student_username AS student_name, t.created_at, ti.amount").
		Joins("JOIN transactions t ON t.id = ti.transaction_id").
		Where("ti.lecturer_id = ? AND t.status = ?", lecturerID, "paid")

	if filter.CourseID != nil {
		query = query.Where("ti.course_id = ?", *filter.CourseID)
	}
	if filter.From != nil {
		query = query.Where("t.created_at >= ?", *filter.From)
	}
	if filter.To != nil {
		query = query.Where("t.created_at <= ?", *filter.To)
	}

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return domain.LecturerTransactionsResponse{}, err
	}

	var rows []txRow
	offset := (filter.Page - 1) * filter.Limit
	if err := query.
		Order("t.created_at DESC").
		Limit(filter.Limit).
		Offset(offset).
		Scan(&rows).Error; err != nil {
		return domain.LecturerTransactionsResponse{}, err
	}

	txnRows := make([]domain.LecturerTransactionRow, len(rows))
	for i, row := range rows {
		txnRows[i] = domain.LecturerTransactionRow{
			TransactionID:   row.TransactionID,
			StudentName:     row.StudentName,
			TransactionDate: row.CreatedAt.UTC().Format(time.RFC3339),
			Amount:          row.Amount,
		}
	}

	return domain.LecturerTransactionsResponse{
		Transactions: txnRows,
		Total:        int(total),
		Page:         filter.Page,
		Limit:        filter.Limit,
	}, nil
}
