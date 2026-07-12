package postgres

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"gorm.io/gorm"

	"github.com/Acad600-TPA/WEB-AO-261/internal/domain"
)

type courseRepository struct {
	db *gorm.DB
}

func NewCourseRepository(db *gorm.DB) domain.CourseRepository {
	return &courseRepository{db: db}
}

func (r *courseRepository) Create(ctx context.Context, course *domain.Course) error {
	return r.db.WithContext(ctx).Create(course).Error
}

func (r *courseRepository) FindByID(ctx context.Context, id int64) (*domain.Course, error) {
	var course domain.Course
	err := r.db.WithContext(ctx).First(&course, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, domain.ErrNotFound
	}
	return &course, err
}

func (r *courseRepository) FindByLecturerID(ctx context.Context, lecturerID int64, status *domain.CourseStatus) ([]*domain.Course, error) {
	q := r.db.WithContext(ctx).Where("lecturer_id = ?", lecturerID)
	if status != nil {
		q = q.Where("status = ?", *status)
	}
	var courses []*domain.Course
	return courses, q.Find(&courses).Error
}

func (r *courseRepository) Updates(ctx context.Context, id int64, fields map[string]interface{}) error {
	return r.db.WithContext(ctx).
		Model(&domain.Course{}).
		Where("id = ?", id).
		Updates(fields).Error
}

func (r *courseRepository) Delete(ctx context.Context, id int64) error {
	return r.db.WithContext(ctx).Delete(&domain.Course{}, id).Error
}

func (r *courseRepository) SearchBM25(ctx context.Context, query string, categoryID *int64, limit int) ([]*domain.Course, error) {
	baseSQL := `
		SELECT *
		FROM courses
		WHERE search_vector @@ plainto_tsquery('english', ?)
		AND status = ?
		AND deleted_at IS NULL
		%s
		ORDER BY ts_rank(search_vector, plainto_tsquery('english', ?)) DESC
		LIMIT ?`

	categoryClause := ""
	args := []interface{}{query, domain.CourseStatusPublished}

	if categoryID != nil {
		categoryClause = "AND category_id = ?"
		args = append(args, *categoryID)
	}

	args = append(args, query, limit)

	sql := fmt.Sprintf(baseSQL, categoryClause)

	var courses []*domain.Course
	return courses, r.db.WithContext(ctx).Raw(sql, args...).Scan(&courses).Error
}

func (r *courseRepository) FindTrending(ctx context.Context, categoryID *int64, limit int) ([]*domain.Course, error) {
	q := r.db.WithContext(ctx).
		Where("status = ?", domain.CourseStatusPublished).
		Order("enrollment_count DESC").
		Limit(limit)

	if categoryID != nil {
		q = q.Where("category_id = ?", *categoryID)
	}

	var courses []*domain.Course
	return courses, q.Find(&courses).Error
}

func (r *courseRepository) IncrementEnrollmentCount(ctx context.Context, courseID int64) error {
	return r.db.WithContext(ctx).
		Model(&domain.Course{}).
		Where("id = ?", courseID).
		UpdateColumn("enrollment_count", gorm.Expr("enrollment_count + 1")).
		Error
}

func (r *courseRepository) UpdateRating(ctx context.Context, courseID int64, newRating float64) error {
	return r.db.WithContext(ctx).
		Model(&domain.Course{}).
		Where("id = ?", courseID).
		UpdateColumn("rating", newRating).
		Error
}

func isDuplicateError(err error) bool {
	if err == nil {
		return false
	}
	return strings.Contains(err.Error(), "23505") ||
		strings.Contains(err.Error(), "unique constraint") ||
		strings.Contains(err.Error(), "duplicate key")
}
