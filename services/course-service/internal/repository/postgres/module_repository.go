package postgres

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"gorm.io/gorm"

	"github.com/Acad600-TPA/WEB-AO-261/internal/domain"
)

type moduleRepository struct {
	db *gorm.DB
}

func NewModuleRepository(db *gorm.DB) domain.ModuleRepository {
	return &moduleRepository{db: db}
}

func (r *moduleRepository) Create(ctx context.Context, module *domain.Module) error {
	return r.db.WithContext(ctx).Create(module).Error
}

func (r *moduleRepository) FindByID(ctx context.Context, id int64) (*domain.Module, error) {
	var module domain.Module
	err := r.db.WithContext(ctx).First(&module, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, domain.ErrNotFound
	}
	return &module, err
}

func (r *moduleRepository) FindByCourseID(ctx context.Context, courseID int64) ([]*domain.Module, error) {
	var modules []*domain.Module
	return modules, r.db.WithContext(ctx).
		Where("course_id = ?", courseID).
		Order("sort_order ASC").
		Find(&modules).Error
}

func (r *moduleRepository) Updates(ctx context.Context, id int64, fields map[string]interface{}) error {
	return r.db.WithContext(ctx).
		Model(&domain.Module{}).
		Where("id = ?", id).
		Updates(fields).Error
}

func (r *moduleRepository) Delete(ctx context.Context, id int64) error {
	return r.db.WithContext(ctx).Delete(&domain.Module{}, id).Error
}

func (r *moduleRepository) Reorder(ctx context.Context, courseID int64, orderedIDs []int64) error {
	if len(orderedIDs) == 0 {
		return domain.ErrInvalidInput
	}

	pairs := make([]string, len(orderedIDs))
	args := make([]interface{}, 0, len(orderedIDs)*2+1)

	for i, id := range orderedIDs {
		pairs[i] = "(?,?)"
		args = append(args, id, i+1)
	}
	args = append(args, courseID)

	sql := fmt.Sprintf(`
		UPDATE modules AS m
		SET sort_order = v.sort_order
		FROM (VALUES %s) AS v(id, sort_order)
		WHERE m.id = v.id::bigint
		AND m.course_id = ?
		AND m.deleted_at IS NULL`,
		strings.Join(pairs, ","),
	)

	return r.db.WithContext(ctx).Exec(sql, args...).Error
}

func (r *moduleRepository) NextSortOrder(ctx context.Context, courseID int64) (int, error) {
	var maxOrder int
	err := r.db.WithContext(ctx).
		Model(&domain.Module{}).
		Where("course_id = ?", courseID).
		Select("COALESCE(MAX(sort_order), 0)").
		Scan(&maxOrder).Error
	return maxOrder + 1, err
}
