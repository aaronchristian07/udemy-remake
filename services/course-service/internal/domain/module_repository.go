package domain

import "context"

type ModuleRepository interface {
	Create(ctx context.Context, module *Module) error
	FindByID(ctx context.Context, id int64) (*Module, error)
	FindByCourseID(ctx context.Context, courseID int64) ([]*Module, error)
	Updates(ctx context.Context, id int64, fields map[string]interface{}) error
	Delete(ctx context.Context, id int64) error
	Reorder(ctx context.Context, courseID int64, orderedIDs []int64) error
	NextSortOrder(ctx context.Context, courseID int64) (int, error)
}
