package domain

import "context"

type CourseSummary struct {
	CourseID               int64
	Title                  string
	Price                  int64
	ThumbnailURL           string
	LecturerID             int64
	LecturerUsername       string
	LecturerProfilePicture string
}

type CourseClient interface {
	CheckEnrollment(ctx context.Context, userID, courseID int64) (bool, error)
	GetCourseSummary(ctx context.Context, courseID int64) (CourseSummary, error)
	GrantEnrollment(ctx context.Context, userID, courseID int64, transactionID string) (int64, error)
}
