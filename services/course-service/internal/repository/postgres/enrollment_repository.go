package postgres

import (
	"context"
	"errors"
	"time"

	"gorm.io/gorm"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
)

type enrollmentRepository struct {
	db *gorm.DB
}

func NewEnrollmentRepository(db *gorm.DB) domain.EnrollmentRepository {
	return &enrollmentRepository{db: db}
}

func (r *enrollmentRepository) Insert(ctx context.Context, enrollment *domain.Enrollment) error {
	err := r.db.WithContext(ctx).Create(enrollment).Error
	if isDuplicateError(err) {
		return domain.ErrDuplicate
	}
	return err
}

func (r *enrollmentRepository) FindEnrollment(ctx context.Context, userID int64, courseID int64) (*domain.Enrollment, error) {
	var enrollment domain.Enrollment
	err := r.db.WithContext(ctx).
		Where("user_id = ? AND course_id = ?", userID, courseID).
		First(&enrollment).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, domain.ErrNotFound
	}
	return &enrollment, err
}

func (r *enrollmentRepository) IsEnrolled(ctx context.Context, userID int64, courseID int64) (bool, error) {
	var exists bool
	err := r.db.WithContext(ctx).Raw(`
		SELECT EXISTS(
			SELECT 1 FROM enrollments
			WHERE user_id = ? AND course_id = ?
		)
	`, userID, courseID).Scan(&exists).Error
	return exists, err
}

func (r *enrollmentRepository) IsEnrolledByComponent(ctx context.Context, userID int64, componentID int64) (bool, error) {
	var exists bool
	err := r.db.WithContext(ctx).Raw(`
		SELECT EXISTS(
			SELECT 1
			FROM enrollments e
			JOIN modules m ON m.course_id = e.course_id
			JOIN components c ON c.module_id = m.id AND c.id = ?
			WHERE e.user_id = ?
			  AND c.deleted_at IS NULL
			  AND m.deleted_at IS NULL
		)
	`, componentID, userID).Scan(&exists).Error
	return exists, err
}

func (r *enrollmentRepository) FindEnrolledCoursesWithProgress(ctx context.Context, userID int64, status string) ([]*domain.CourseProgressResponse, error) {
	type row struct {
		ID                     int64               `gorm:"column:id"`
		LecturerID             int64               `gorm:"column:lecturer_id"`
		LecturerUsername       string              `gorm:"column:lecturer_username"`
		LecturerProfilePicture string              `gorm:"column:lecturer_profile_picture"`
		Title                  string              `gorm:"column:title"`
		Description            string              `gorm:"column:description"`
		Price                  int64               `gorm:"column:price"`
		CategoryID             int64               `gorm:"column:category_id"`
		CategoryName           string              `gorm:"column:category_name"`
		Level                  domain.CourseLevel  `gorm:"column:level"`
		ThumbnailURL           string              `gorm:"column:thumbnail_url"`
		CourseStatus           domain.CourseStatus `gorm:"column:course_status"`
		Rating                 float64             `gorm:"column:rating"`
		EnrollmentCount        int                 `gorm:"column:enrollment_count"`
		CreatedAt              time.Time           `gorm:"column:created_at"`
		UpdatedAt              time.Time           `gorm:"column:updated_at"`
		EnrolledAt             time.Time           `gorm:"column:enrolled_at"`
		TotalComponents        int                 `gorm:"column:total_components"`
		CompletedComponents    int                 `gorm:"column:completed_components"`
	}

	baseSQL := `
		SELECT
			c.id,
			c.lecturer_id,
			c.lecturer_username,
			c.lecturer_profile_picture,
			c.title,
			c.description,
			c.price,
			c.category_id,
			cat.name                         AS category_name,
			c.level,
			c.thumbnail_url,
			c.status                         AS course_status,
			c.rating,
			c.enrollment_count,
			c.created_at,
			c.updated_at,
			e.created_at                     AS enrolled_at,
			COUNT(DISTINCT comp.id)          AS total_components,
			COUNT(DISTINCT cc.component_id)  AS completed_components
		FROM enrollments e
		JOIN courses c
			ON c.id = e.course_id
			AND c.deleted_at IS NULL
		JOIN categories cat
			ON cat.id = c.category_id
		LEFT JOIN modules m
			ON m.course_id = c.id
			AND m.deleted_at IS NULL
		LEFT JOIN components comp
			ON comp.module_id = m.id
			AND comp.deleted_at IS NULL
		LEFT JOIN component_completions cc
			ON cc.component_id = comp.id
			AND cc.user_id = ?
		WHERE e.user_id = ?
		GROUP BY c.id, cat.name, e.created_at`

	args := []interface{}{userID, userID}

	switch status {
	case "not_started":
		baseSQL += "\nHAVING COUNT(DISTINCT cc.component_id) = 0"
	case "completed":
		baseSQL += "\nHAVING COUNT(DISTINCT comp.id) > 0 AND COUNT(DISTINCT comp.id) = COUNT(DISTINCT cc.component_id)"
	case "in_progress":
		baseSQL += "\nHAVING COUNT(DISTINCT cc.component_id) > 0 AND COUNT(DISTINCT comp.id) != COUNT(DISTINCT cc.component_id)"
	}

	var rows []row
	if err := r.db.WithContext(ctx).Raw(baseSQL, args...).Scan(&rows).Error; err != nil {
		return nil, err
	}

	result := make([]*domain.CourseProgressResponse, len(rows))
	for i, rw := range rows {
		var progressPercent float64
		if rw.TotalComponents > 0 {
			progressPercent = float64(rw.CompletedComponents) / float64(rw.TotalComponents) * 100
		}

		var derivedStatus string
		switch {
		case rw.CompletedComponents == 0:
			derivedStatus = "not_started"
		case rw.TotalComponents > 0 && rw.CompletedComponents == rw.TotalComponents:
			derivedStatus = "completed"
		default:
			derivedStatus = "in_progress"
		}

		result[i] = &domain.CourseProgressResponse{
			CourseResponse: domain.CourseResponse{
				ID:                     rw.ID,
				LecturerID:             rw.LecturerID,
				LecturerUsername:       rw.LecturerUsername,
				LecturerProfilePicture: rw.LecturerProfilePicture,
				Title:                  rw.Title,
				Description:            rw.Description,
				Price:                  rw.Price,
				Category:               domain.CategoryResponse{ID: rw.CategoryID, Name: rw.CategoryName},
				Level:                  rw.Level,
				ThumbnailURL:           rw.ThumbnailURL,
				Status:                 rw.CourseStatus,
				Rating:                 rw.Rating,
				EnrollmentCount:        rw.EnrollmentCount,
				CreatedAt:              rw.CreatedAt,
				UpdatedAt:              rw.UpdatedAt,
			},
			CompletedComponents: rw.CompletedComponents,
			TotalComponents:     rw.TotalComponents,
			ProgressPercent:     progressPercent,
			EnrolledAt:          rw.EnrolledAt,
			DerivedStatus:       derivedStatus,
		}
	}

	return result, nil
}

func (r *enrollmentRepository) GetUserCourseStats(ctx context.Context, userID int64) (enrolledCount int64, completedCount int64, err error) {
	err = r.db.WithContext(ctx).
		Model(&domain.Enrollment{}).
		Where("user_id = ?", userID).
		Count(&enrolledCount).Error
	if err != nil {
		return 0, 0, err
	}

	err = r.db.WithContext(ctx).Raw(`
		SELECT COUNT(*) FROM (
			SELECT e.course_id
			FROM enrollments e
			JOIN components c ON c.module_id IN (
				SELECT id FROM modules WHERE course_id = e.course_id AND deleted_at IS NULL
			)
			LEFT JOIN component_completions cc
				ON cc.component_id = c.id AND cc.user_id = e.user_id
			WHERE e.user_id = ?
			  AND c.deleted_at IS NULL
			GROUP BY e.course_id
			HAVING COUNT(c.id) > 0
			   AND COUNT(c.id) = COUNT(cc.id)
		) completed_courses
	`, userID).Scan(&completedCount).Error

	return enrolledCount, completedCount, err
}
