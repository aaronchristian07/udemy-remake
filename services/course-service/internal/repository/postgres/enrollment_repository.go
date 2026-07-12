package postgres

import (
	"context"
	"errors"
	"time"

	"gorm.io/gorm"

	"github.com/Acad600-TPA/WEB-AO-261/internal/domain"
)

type enrollmentRepository struct {
	db *gorm.DB
}

func NewEnrollmentRepository(db *gorm.DB) domain.EnrollmentRepository {
	return &enrollmentRepository{db: db}
}

func (r *enrollmentRepository) Create(ctx context.Context, enrollment *domain.Enrollment) error {
	err := r.db.WithContext(ctx).Create(enrollment).Error
	if isDuplicateError(err) {
		return domain.ErrDuplicate
	}
	return err
}

func (r *enrollmentRepository) FindByUserAndCourse(ctx context.Context, userID, courseID int64) (*domain.Enrollment, error) {
	var enrollment domain.Enrollment
	err := r.db.WithContext(ctx).
		Where("user_id = ? AND course_id = ?", userID, courseID).
		First(&enrollment).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, domain.ErrNotFound
	}
	return &enrollment, err
}

func (r *enrollmentRepository) ExistsByUserAndCourse(ctx context.Context, userID, courseID int64) (bool, error) {
	var exists bool
	err := r.db.WithContext(ctx).Raw(`
		SELECT EXISTS(
			SELECT 1 FROM enrollments
			WHERE user_id = ? AND course_id = ?
		)
	`, userID, courseID).Scan(&exists).Error
	return exists, err
}

func (r *enrollmentRepository) FindByUserID(ctx context.Context, userID int64) ([]*domain.Enrollment, error) {
	var enrollments []*domain.Enrollment
	return enrollments, r.db.WithContext(ctx).
		Where("user_id = ?", userID).
		Order("created_at DESC").
		Find(&enrollments).Error
}

func (r *enrollmentRepository) FindByCourseID(ctx context.Context, courseID int64) ([]*domain.Enrollment, error) {
	var enrollments []*domain.Enrollment
	return enrollments, r.db.WithContext(ctx).
		Where("course_id = ?", courseID).
		Order("created_at DESC").
		Find(&enrollments).Error
}

func (r *enrollmentRepository) FindEnrolledCoursesWithProgress(ctx context.Context, userID int64, status *string) ([]*domain.CourseWithProgress, error) {
	type row struct {
		ID                     int64               `gorm:"column:id"`
		LecturerID             int64               `gorm:"column:lecturer_id"`
		LecturerUsername       string              `gorm:"column:lecturer_username"`
		LecturerProfilePicture string              `gorm:"column:lecturer_profile_picture"`
		Title                  string              `gorm:"column:title"`
		Description            string              `gorm:"column:description"`
		Price                  int64               `gorm:"column:price"`
		CategoryID             int64               `gorm:"column:category_id"`
		Level                  domain.CourseLevel  `gorm:"column:level"`
		ThumbnailURL           string              `gorm:"column:thumbnail_url"`
		Status                 domain.CourseStatus `gorm:"column:status"`
		Rating                 float64             `gorm:"column:rating"`
		EnrollmentCount        int64               `gorm:"column:enrollment_count"`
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
			c.level,
			c.thumbnail_url,
			c.status,
			c.rating,
			c.enrollment_count,
			c.created_at,
			c.updated_at,
			e.created_at                    AS enrolled_at,
			COUNT(DISTINCT comp.id)         AS total_components,
			COUNT(DISTINCT cc.component_id) AS completed_components
		FROM enrollments e
		JOIN courses c
			ON c.id = e.course_id
			AND c.deleted_at IS NULL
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
		GROUP BY c.id, e.created_at`

	args := []interface{}{userID, userID}

	if status != nil {
		switch *status {
		case "not_started":
			baseSQL += "\nHAVING COUNT(DISTINCT cc.component_id) = 0"
		case "completed":
			baseSQL += "\nHAVING COUNT(DISTINCT comp.id) > 0 AND COUNT(DISTINCT comp.id) = COUNT(DISTINCT cc.component_id)"
		case "in_progress":
			baseSQL += "\nHAVING COUNT(DISTINCT cc.component_id) > 0 AND COUNT(DISTINCT comp.id) != COUNT(DISTINCT cc.component_id)"
		}
	}

	var rows []row
	if err := r.db.WithContext(ctx).Raw(baseSQL, args...).Scan(&rows).Error; err != nil {
		return nil, err
	}

	result := make([]*domain.CourseWithProgress, len(rows))
	for i, rw := range rows {
		result[i] = &domain.CourseWithProgress{
			Course: domain.Course{
				Base: domain.Base{
					ID:        rw.ID,
					CreatedAt: rw.CreatedAt,
					UpdatedAt: rw.UpdatedAt,
				},
				LecturerID:             rw.LecturerID,
				LecturerUsername:       rw.LecturerUsername,
				LecturerProfilePicture: rw.LecturerProfilePicture,
				Title:                  rw.Title,
				Description:            rw.Description,
				Price:                  rw.Price,
				CategoryID:             rw.CategoryID,
				Level:                  rw.Level,
				ThumbnailURL:           rw.ThumbnailURL,
				Status:                 rw.Status,
				Rating:                 rw.Rating,
				EnrollmentCount:        rw.EnrollmentCount,
			},
			EnrolledAt:          rw.EnrolledAt,
			TotalComponents:     rw.TotalComponents,
			CompletedComponents: rw.CompletedComponents,
		}
	}

	return result, nil
}
