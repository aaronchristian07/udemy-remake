package postgres

import (
	"context"

	"gorm.io/gorm"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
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

func (r *completionRepository) FindCompletedIDsByModule(ctx context.Context, userID int64, moduleID int64) ([]int64, error) {
	var ids []int64
	err := r.db.WithContext(ctx).Raw(`
		SELECT cc.component_id
		FROM component_completions cc
		JOIN components c
			ON c.id = cc.component_id
			AND c.module_id = ?
			AND c.deleted_at IS NULL
		WHERE cc.user_id = ?
	`, moduleID, userID).Scan(&ids).Error
	return ids, err
}
