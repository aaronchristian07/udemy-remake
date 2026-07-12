package postgres

import (
	"context"
	"errors"
	"time"

	"gorm.io/gorm"

	"github.com/Acad600-TPA/WEB-AO-261/internal/domain"
)

type componentRepository struct {
	db *gorm.DB
}

func NewComponentRepository(db *gorm.DB) domain.ComponentRepository {
	return &componentRepository{db: db}
}

func (r *componentRepository) Create(ctx context.Context, component *domain.Component) error {
	return r.db.WithContext(ctx).Create(component).Error
}

func (r *componentRepository) FindByID(ctx context.Context, id int64) (*domain.Component, error) {
	var component domain.Component
	err := r.db.WithContext(ctx).First(&component, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, domain.ErrNotFound
	}
	return &component, err
}

func (r *componentRepository) FindByIDWithModule(ctx context.Context, id int64) (*domain.Component, *domain.Module, error) {
	type row struct {
		CID        int64                  `gorm:"column:c_id"`
		CModuleID  int64                  `gorm:"column:c_module_id"`
		CType      domain.ComponentType   `gorm:"column:c_type"`
		CTitle     string                 `gorm:"column:c_title"`
		CStatus    domain.ComponentStatus `gorm:"column:c_status"`
		CSortOrder int                    `gorm:"column:c_sort_order"`
		CCreatedAt time.Time              `gorm:"column:c_created_at"`
		CUpdatedAt time.Time              `gorm:"column:c_updated_at"`

		MID          int64     `gorm:"column:m_id"`
		MCourseID    int64     `gorm:"column:m_course_id"`
		MTitle       string    `gorm:"column:m_title"`
		MDescription string    `gorm:"column:m_description"`
		MSortOrder   int       `gorm:"column:m_sort_order"`
		MCreatedAt   time.Time `gorm:"column:m_created_at"`
		MUpdatedAt   time.Time `gorm:"column:m_updated_at"`
	}

	var result row
	err := r.db.WithContext(ctx).Raw(`
		SELECT
			c.id          AS c_id,
			c.module_id   AS c_module_id,
			c."type"      AS c_type,
			c.title       AS c_title,
			c.status      AS c_status,
			c.sort_order  AS c_sort_order,
			c.created_at  AS c_created_at,
			c.updated_at  AS c_updated_at,
			m.id          AS m_id,
			m.course_id   AS m_course_id,
			m.title       AS m_title,
			m.description AS m_description,
			m.sort_order  AS m_sort_order,
			m.created_at  AS m_created_at,
			m.updated_at  AS m_updated_at
		FROM components c
		JOIN modules m ON m.id = c.module_id AND m.deleted_at IS NULL
		WHERE c.id = ? AND c.deleted_at IS NULL
	`, id).Scan(&result).Error

	if err != nil {
		return nil, nil, err
	}

	if result.CID == 0 {
		return nil, nil, domain.ErrNotFound
	}

	component := &domain.Component{
		Base:      domain.Base{ID: result.CID, CreatedAt: result.CCreatedAt, UpdatedAt: result.CUpdatedAt},
		ModuleID:  result.CModuleID,
		Type:      result.CType,
		Title:     result.CTitle,
		Status:    result.CStatus,
		SortOrder: result.CSortOrder,
	}

	module := &domain.Module{
		Base:        domain.Base{ID: result.MID, CreatedAt: result.MCreatedAt, UpdatedAt: result.MUpdatedAt},
		CourseID:    result.MCourseID,
		Title:       result.MTitle,
		Description: result.MDescription,
		SortOrder:   result.MSortOrder,
	}

	return component, module, nil
}

func (r *componentRepository) FindByModuleID(ctx context.Context, moduleID int64) ([]*domain.Component, error) {
	var components []*domain.Component
	return components, r.db.WithContext(ctx).
		Where("module_id = ?", moduleID).
		Order("sort_order ASC").
		Find(&components).Error
}

func (r *componentRepository) Updates(ctx context.Context, id int64, fields map[string]interface{}) error {
	return r.db.WithContext(ctx).
		Model(&domain.Component{}).
		Where("id = ?", id).
		Updates(fields).Error
}

func (r *componentRepository) Delete(ctx context.Context, id int64) error {
	return r.db.WithContext(ctx).Delete(&domain.Component{}, id).Error
}

func (r *componentRepository) UpdateStatus(ctx context.Context, id int64, status domain.ComponentStatus) error {
	return r.db.WithContext(ctx).
		Model(&domain.Component{}).
		Where("id = ?", id).
		UpdateColumn("status", status).
		Error
}

func (r *componentRepository) CountByModuleID(ctx context.Context, moduleID int64) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Model(&domain.Component{}).
		Where("module_id = ?", moduleID).
		Count(&count).Error
	return count, err
}

func (r *componentRepository) NextSortOrder(ctx context.Context, moduleID int64) (int, error) {
	var maxOrder int
	err := r.db.WithContext(ctx).
		Model(&domain.Component{}).
		Where("module_id = ?", moduleID).
		Select("COALESCE(MAX(sort_order), 0)").
		Scan(&maxOrder).Error
	return maxOrder + 1, err
}
