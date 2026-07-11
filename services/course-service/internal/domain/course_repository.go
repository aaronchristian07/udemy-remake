package domain

import "context"

type CourseRepository interface {
	Create(ctx context.Context, course *Course) error
	FindByID(ctx context.Context, id int64) (*Course, error)
	FindByLecturerID(ctx context.Context, lecturerID int64, status *CourseStatus) ([]*Course, error)
	Updates(ctx context.Context, id int64, fields map[string]interface{}) error
	Delete(ctx context.Context, id int64) error
	SearchBM25(ctx context.Context, query string, categoryID *int64, limit int) ([]*Course, error)
	FindTrending(ctx context.Context, categoryID *int64, limit int) ([]*Course, error)
	IncrementEnrollmentCount(ctx context.Context, courseID int64) error
	UpdateRating(ctx context.Context, courseID int64, newRating float64) error
}
