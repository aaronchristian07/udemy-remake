package postgres

import (
	"context"

	"gorm.io/gorm"

	"github.com/Acad600-TPA/WEB-AO-261/internal/domain"
)

type completionRepository struct {
	db *gorm.DB
}

func NewCompletionRepository(db *gorm.DB) domain.CompletionRepository {
	return &completionRepository{db: db}
}

func (r *completionRepository) Upsert(ctx context.Context, completion *domain.ComponentCompletion) error {
	return r.db.WithContext(ctx).Exec(`
		INSERT INTO component_completions (user_id, component_id, completed_at)
		VALUES (?, ?, NOW())
		ON CONFLICT (user_id, component_id) DO NOTHING
	`, completion.UserID, completion.ComponentID).Error
}

func (r *completionRepository) ExistsByUserAndComponent(ctx context.Context, userID, componentID int64) (bool, error) {
	var exists bool
	err := r.db.WithContext(ctx).Raw(`
		SELECT EXISTS(
			SELECT 1 FROM component_completions
			WHERE user_id = ? AND component_id = ?
		)
	`, userID, componentID).Scan(&exists).Error
	return exists, err
}

func (r *completionRepository) CountByUserAndModule(ctx context.Context, userID, moduleID int64) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).Raw(`
		SELECT COUNT(DISTINCT cc.component_id)
		FROM component_completions cc
		JOIN components c
			ON c.id = cc.component_id
			AND c.module_id = ?
			AND c.deleted_at IS NULL
		WHERE cc.user_id = ?
	`, moduleID, userID).Scan(&count).Error
	return count, err
}

func (r *completionRepository) CountByUserAndCourse(ctx context.Context, userID, courseID int64) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).Raw(`
		SELECT COUNT(DISTINCT cc.component_id)
		FROM component_completions cc
		JOIN components c
			ON c.id = cc.component_id
			AND c.deleted_at IS NULL
		JOIN modules m
			ON m.id = c.module_id
			AND m.course_id = ?
			AND m.deleted_at IS NULL
		WHERE cc.user_id = ?
	`, courseID, userID).Scan(&count).Error
	return count, err
}
