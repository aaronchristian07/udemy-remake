package domain

import (
	"context"
	"time"
)

type Enrollment struct {
	ID            int64     `gorm:"primaryKey;autoIncrement"`
	UserID        int64     `gorm:"not null;index"`
	CourseID      int64     `gorm:"not null;index"`
	TransactionID string    `gorm:"type:varchar(100);not null"`
	CreatedAt     time.Time `gorm:"not null;autoCreateTime"`
}

type EnrollmentRepository interface {
	Create(ctx context.Context, enrollment *Enrollment) error
	FindByUserAndCourse(ctx context.Context, userID, courseID int64) (*Enrollment, error)
	ExistsByUserAndCourse(ctx context.Context, userID, courseID int64) (bool, error)
	FindByUserID(ctx context.Context, userID int64) ([]*Enrollment, error)
	FindByCourseID(ctx context.Context, courseID int64) ([]*Enrollment, error)
	FindEnrolledCoursesWithProgress(ctx context.Context, userID int64, status *string) ([]*CourseWithProgress, error)
}
