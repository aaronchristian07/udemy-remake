package postgres

import (
	"context"
	"errors"

	"gorm.io/gorm"

	"github.com/Acad600-TPA/WEB-AO-261/internal/domain"
)

type ratingRepository struct {
	db *gorm.DB
}

func NewRatingRepository(db *gorm.DB) domain.RatingRepository {
	return &ratingRepository{db: db}
}

func (r *ratingRepository) Upsert(ctx context.Context, rating *domain.CourseRating) error {
	return r.db.WithContext(ctx).Exec(`
		INSERT INTO course_ratings (user_id, course_id, stars, created_at, updated_at)
		VALUES (?, ?, ?, NOW(), NOW())
		ON CONFLICT (user_id, course_id)
		DO UPDATE SET stars = EXCLUDED.stars, updated_at = NOW()
	`, rating.UserID, rating.CourseID, rating.Stars).Error
}

func (r *ratingRepository) AverageForCourse(ctx context.Context, courseID int64) (float64, error) {
	var avg float64
	err := r.db.WithContext(ctx).Raw(`
		SELECT COALESCE(AVG(stars), 0)
		FROM course_ratings
		WHERE course_id = ?
	`, courseID).Scan(&avg).Error
	return avg, err
}

func (r *ratingRepository) FindByUserAndCourse(ctx context.Context, userID, courseID int64) (*domain.CourseRating, error) {
	var rating domain.CourseRating
	err := r.db.WithContext(ctx).
		Where("user_id = ? AND course_id = ?", userID, courseID).
		First(&rating).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, domain.ErrNotFound
	}
	return &rating, err
}
