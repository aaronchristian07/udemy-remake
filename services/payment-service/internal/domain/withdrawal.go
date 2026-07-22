package domain

import "time"

type Withdrawal struct {
	ID         int64     `gorm:"primaryKey;autoIncrement;column:id"`
	LecturerID int64     `gorm:"not null;index;column:lecturer_id"`
	Amount     int64     `gorm:"not null;column:amount"`
	Status     string    `gorm:"not null;default:'completed';column:status"`
	CreatedAt  time.Time `gorm:"not null;autoCreateTime;column:created_at"`
}
