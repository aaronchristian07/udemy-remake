package domain

import "context"

type CartRepository interface {
	FindByUserID(ctx context.Context, userID int64) ([]CartItem, error)
	Upsert(ctx context.Context, item CartItem) error
	DeleteItem(ctx context.Context, userID, courseID int64) error
	DeleteByUserAndCourses(ctx context.Context, userID int64, courseIDs []int64) error
}
