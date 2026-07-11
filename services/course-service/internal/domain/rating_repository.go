package domain

import "context"

type RatingRepository interface {
	Upsert(ctx context.Context, rating *CourseRating) error
	AverageForCourse(ctx context.Context, courseID int64) (float64, error)
	FindByUserAndCourse(ctx context.Context, userID, courseID int64) (*CourseRating, error)
}
