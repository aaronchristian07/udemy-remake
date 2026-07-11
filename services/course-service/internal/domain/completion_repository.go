package domain

import "context"

type CompletionRepository interface {
	Upsert(ctx context.Context, completion *ComponentCompletion) error
	ExistsByUserAndComponent(ctx context.Context, userID, componentID int64) (bool, error)
	CountByUserAndModule(ctx context.Context, userID, moduleID int64) (int64, error)
	CountByUserAndCourse(ctx context.Context, userID, courseID int64) (int64, error)
}
