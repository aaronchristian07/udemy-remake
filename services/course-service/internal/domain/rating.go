package domain

import (
	"time"
)

type CourseRating struct {
	ID        int64     `gorm:"primaryKey;autoIncrement"`
	UserID    int64     `gorm:"not null;uniqueIndex:uq_user_course_rating"`
	CourseID  int64     `gorm:"not null;uniqueIndex:uq_user_course_rating;index"`
	Stars     int       `gorm:"not null"`
	CreatedAt time.Time `gorm:"not null;autoCreateTime"`
	UpdatedAt time.Time `gorm:"not null;autoUpdateTime"`
}
