package domain

import "time"

type Transaction struct {
	ID          int64             `gorm:"primaryKey;autoIncrement;column:id"`
	UserID      int64             `gorm:"not null;index;column:user_id"`
	Status      string            `gorm:"not null;default:'pending';column:status"` // "pending" | "paid" | "failed"
	TotalAmount int64             `gorm:"not null;column:total_amount"`
	ExternalID  string            `gorm:"not null;uniqueIndex;column:external_id"`
	SnapToken   string            `gorm:"column:snap_token"`
	CreatedAt   time.Time         `gorm:"not null;autoCreateTime;column:created_at"`
	Items       []TransactionItem `gorm:"foreignKey:TransactionID;references:ID"`
}

type TransactionItem struct {
	ID              int64  `gorm:"primaryKey;autoIncrement;column:id"`
	TransactionID   int64  `gorm:"not null;index;column:transaction_id"`
	CourseID        int64  `gorm:"not null;column:course_id"`
	LecturerID      int64  `gorm:"not null;index;column:lecturer_id"`
	Amount          int64  `gorm:"not null;column:amount"`
	StudentUsername string `gorm:"not null;default:'';column:student_username"`
}

func (t *Transaction) CourseIDs() []int64 {
	ids := make([]int64, len(t.Items))
	for i, item := range t.Items {
		ids[i] = item.CourseID
	}
	return ids
}
