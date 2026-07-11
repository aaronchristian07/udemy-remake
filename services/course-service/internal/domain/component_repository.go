package domain

import "context"

type ComponentRepository interface {
	Create(ctx context.Context, component *Component) error
	FindByID(ctx context.Context, id int64) (*Component, error)
	FindByIDWithModule(ctx context.Context, id int64) (*Component, *Module, error)
	FindByModuleID(ctx context.Context, moduleID int64) ([]*Component, error)
	Updates(ctx context.Context, id int64, fields map[string]interface{}) error
	Delete(ctx context.Context, id int64) error
	UpdateStatus(ctx context.Context, id int64, status ComponentStatus) error
	CountByModuleID(ctx context.Context, moduleID int64) (int64, error)
	NextSortOrder(ctx context.Context, moduleID int64) (int, error)
}
