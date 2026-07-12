package domain

import (
	"time"
)

type Enrollment struct {
	ID            int64     `gorm:"primaryKey;autoIncrement"`
	UserID        int64     `gorm:"not null;index"`
	CourseID      int64     `gorm:"not null;index"`
	TransactionID string    `gorm:"type:varchar(100);not null"`
	CreatedAt     time.Time `gorm:"not null;autoCreateTime"`
}
