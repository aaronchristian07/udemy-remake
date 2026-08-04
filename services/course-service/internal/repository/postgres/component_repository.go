package postgres

import (
	"context"
	"fmt"
	"time"

	"gorm.io/gorm"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
)

type componentRepository struct {
	db *gorm.DB
}

func NewComponentRepository(db *gorm.DB) domain.ComponentRepository {
	return &componentRepository{db: db}
}

func (r *componentRepository) Insert(ctx context.Context, component *domain.Component) error {
	return r.db.WithContext(ctx).Create(component).Error
}

func (r *componentRepository) FindByIDWithModule(ctx context.Context, id int64) (*domain.Component, *domain.Module, error) {
	type row struct {
		CID             int64                  `gorm:"column:c_id"`
		CModuleID       int64                  `gorm:"column:c_module_id"`
		CType           domain.ComponentType   `gorm:"column:c_type"`
		CTitle          string                 `gorm:"column:c_title"`
		CStatus         domain.ComponentStatus `gorm:"column:c_status"`
		CSortOrder      int                    `gorm:"column:c_sort_order"`
		CStoredFilename string                 `gorm:"column:c_stored_filename"`
		CCreatedAt      time.Time              `gorm:"column:c_created_at"`
		CUpdatedAt      time.Time              `gorm:"column:c_updated_at"`
		MID             int64                  `gorm:"column:m_id"`
		MCourseID       int64                  `gorm:"column:m_course_id"`
		MTitle          string                 `gorm:"column:m_title"`
		MDesc           string                 `gorm:"column:m_description"`
		MSortOrder      int                    `gorm:"column:m_sort_order"`
		MCreatedAt      time.Time              `gorm:"column:m_created_at"`
		MUpdatedAt      time.Time              `gorm:"column:m_updated_at"`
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
			c.stored_filename  AS c_stored_filename,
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
		Base:           domain.Base{ID: result.CID, CreatedAt: result.CCreatedAt, UpdatedAt: result.CUpdatedAt},
		ModuleID:       result.CModuleID,
		Type:           result.CType,
		Title:          result.CTitle,
		Status:         result.CStatus,
		SortOrder:      result.CSortOrder,
		StoredFilename: result.CStoredFilename,
	}
	module := &domain.Module{
		Base:        domain.Base{ID: result.MID, CreatedAt: result.MCreatedAt, UpdatedAt: result.MUpdatedAt},
		CourseID:    result.MCourseID,
		Title:       result.MTitle,
		Description: result.MDesc,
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

func (r *componentRepository) UpdateStatus(ctx context.Context, componentID int64, status domain.ComponentStatus) error {
	err := r.db.WithContext(ctx).
		Model(&domain.Component{}).
		Where("id = ?", componentID).
		Update("status", status).Error
	if err != nil {
		return fmt.Errorf("failed to update component status: %w", err)
	}
	return nil
}

func (r *componentRepository) SetStoredFilename(ctx context.Context, componentID int64, filename string) error {
	err := r.db.WithContext(ctx).
		Model(&domain.Component{}).
		Where("id = ?", componentID).
		Update("stored_filename", filename).Error
	if err != nil {
		return fmt.Errorf("failed to set component filename: %w", err)
	}
	return nil
}

func (r *componentRepository) UpdateEmbedStatus(ctx context.Context, componentID int64, status domain.EmbedStatus) error {
	err := r.db.WithContext(ctx).
		Model(&domain.Component{}).
		Where("id = ?", componentID).
		Update("embed_status", status).Error
	if err != nil {
		return fmt.Errorf("failed to update component embed status: %w", err)
	}
	return nil
}

func (r *componentRepository) FindPendingEmbeds(ctx context.Context) ([]*domain.PendingEmbed, error) {
	var pending []*domain.PendingEmbed
	err := r.db.WithContext(ctx).Raw(`
		SELECT
			c.id             AS component_id,
			c.module_id      AS module_id,
			m.course_id      AS course_id,
			c.stored_filename AS stored_filename
		FROM components c
		JOIN modules m ON m.id = c.module_id AND m.deleted_at IS NULL
		WHERE c.deleted_at IS NULL
		  AND c.type = 'document'
		  AND c.status = 'ready'
		  AND c.embed_status != 'embedded'
	`).Scan(&pending).Error
	if err != nil {
		return nil, fmt.Errorf("failed to find pending embeds: %w", err)
	}
	return pending, nil
}
