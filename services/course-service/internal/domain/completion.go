package domain

import (
	"time"
)

type ComponentCompletion struct {
	ID          int64     `gorm:"primaryKey;autoIncrement"`
	UserID      int64     `gorm:"not null;uniqueIndex:uq_user_component"`
	ComponentID int64     `gorm:"not null;uniqueIndex:uq_user_component"`
	CompletedAt time.Time `gorm:"not null;autoCreateTime"`
}
