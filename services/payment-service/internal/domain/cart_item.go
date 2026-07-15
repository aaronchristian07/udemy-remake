package domain

import "time"

type CartItem struct {
	UserID       int64     `gorm:"primaryKey;column:user_id"`
	CourseID     int64     `gorm:"primaryKey;column:course_id"`
	Title        string    `gorm:"not null;column:title"`
	ThumbnailURL string    `gorm:"not null;default:'';column:thumbnail_url"`
	Price        int64     `gorm:"not null;column:price"`
	AddedAt      time.Time `gorm:"not null;autoCreateTime;column:added_at"`
}
