package postgres

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"gorm.io/gorm"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
)

type moduleRepository struct {
	db *gorm.DB
}

func NewModuleRepository(db *gorm.DB) domain.ModuleRepository {
	return &moduleRepository{db: db}
}

func (r *moduleRepository) Insert(ctx context.Context, module *domain.Module) error {
	return r.db.WithContext(ctx).Create(module).Error
}

func (r *moduleRepository) Update(ctx context.Context, module *domain.Module) error {
	return r.db.WithContext(ctx).Save(module).Error
}

func (r *moduleRepository) FindByID(ctx context.Context, id int64) (*domain.Module, error) {
	var module domain.Module
	err := r.db.WithContext(ctx).First(&module, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, domain.ErrNotFound
	}
	return &module, err
}

func (r *moduleRepository) Reorder(ctx context.Context, courseID int64, moduleIDs []int64) error {
	if len(moduleIDs) == 0 {
		return domain.ErrInvalidInput
	}

	whenParts := make([]string, len(moduleIDs))
	inParts := make([]string, len(moduleIDs))
	args := make([]interface{}, 0, len(moduleIDs)*3+1)

	for i, id := range moduleIDs {
		whenParts[i] = "WHEN ? THEN ?::bigint"
		args = append(args, id, int64(i+1))
	}
	for i, id := range moduleIDs {
		inParts[i] = "?"
		args = append(args, id)
	}
	args = append(args, courseID)

	query := fmt.Sprintf(`
		UPDATE modules
		SET sort_order = CASE id %s END
		WHERE id IN (%s) AND course_id = ? AND deleted_at IS NULL`,
		strings.Join(whenParts, " "),
		strings.Join(inParts, ","),
	)

	return r.db.WithContext(ctx).Exec(query, args...).Error
}
