package postgres

import (
	"context"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
	"gorm.io/gorm"
)

type quizRepository struct{ db *gorm.DB }

func NewQuizRepository(db *gorm.DB) domain.QuizRepository {
	return &quizRepository{db: db}
}

func (r *quizRepository) ReplaceQuestions(ctx context.Context, componentID int64, questions []*domain.QuizQuestion) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("component_id = ?", componentID).Delete(&domain.QuizQuestion{}).Error; err != nil {
			return err
		}
		if len(questions) == 0 {
			return nil
		}
		for _, q := range questions {
			q.ComponentID = componentID
		}
		return tx.Create(questions).Error
	})
}

func (r *quizRepository) FindByComponentID(ctx context.Context, componentID int64) ([]*domain.QuizQuestion, error) {
	var questions []*domain.QuizQuestion
	err := r.db.WithContext(ctx).
		Where("component_id = ?", componentID).
		Order("id ASC").
		Find(&questions).Error
	return questions, err
}
