package domain

import (
	"context"
)

type CourseStats struct {
	EnrolledCount  int64
	CompletedCount int64
}

type CourseClient interface {
	GetUserCourseStats(ctx context.Context, userID int64) (CourseStats, error)
}
