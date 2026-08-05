package postgres

import (
	"context"
	"encoding/json"
	"time"

	"gorm.io/gorm"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
)

type courseRepository struct {
	db    *gorm.DB
	cache domain.TrendingCache
}

func NewCourseRepository(db *gorm.DB, cache domain.TrendingCache) domain.CourseRepository {
	return &courseRepository{db: db, cache: cache}
}

func (r *courseRepository) Insert(ctx context.Context, course *domain.Course) error {
	return r.db.WithContext(ctx).Create(course).Error
}

func (r *courseRepository) Update(ctx context.Context, course *domain.Course) error {
	return r.db.WithContext(ctx).Save(course).Error
}

func (r *courseRepository) FindByIDCatalog(ctx context.Context, id int64) (*domain.CourseResponse, error) {
	type row struct {
		domain.Course
		CategoryName string `gorm:"column:category_name"`
		ModuleCount  int    `gorm:"column:module_count"`
	}

	var result row
	err := r.db.WithContext(ctx).Raw(`
		SELECT c.*,
		       cat.name AS category_name,
		       (SELECT COUNT(*) FROM modules m
		        WHERE m.course_id = c.id AND m.deleted_at IS NULL) AS module_count
		FROM courses c
		JOIN categories cat ON cat.id = c.category_id
		WHERE c.id = ? AND c.deleted_at IS NULL
	`, id).Scan(&result).Error
	if err != nil {
		return nil, err
	}
	if result.Course.ID == 0 {
		return nil, domain.ErrNotFound
	}

	return courseToResponse(result.Course, result.CategoryName, result.ModuleCount, nil), nil
}

func (r *courseRepository) FindByIDWithModules(ctx context.Context, id, userID int64) (*domain.CourseResponse, error) {
	type courseRow struct {
		domain.Course
		CategoryName string `gorm:"column:category_name"`
	}
	var cr courseRow
	err := r.db.WithContext(ctx).Raw(`
		SELECT c.*, cat.name AS category_name
		FROM courses c
		JOIN categories cat ON cat.id = c.category_id
		WHERE c.id = ? AND c.deleted_at IS NULL
	`, id).Scan(&cr).Error
	if err != nil {
		return nil, err
	}
	if cr.Course.ID == 0 {
		return nil, domain.ErrNotFound
	}

	var modules []domain.Module
	if err := r.db.WithContext(ctx).
		Where("course_id = ?", id).
		Order("sort_order ASC").
		Find(&modules).Error; err != nil {
		return nil, err
	}

	moduleIDs := make([]int64, len(modules))
	for i, m := range modules {
		moduleIDs[i] = m.ID
	}

	var components []domain.Component
	if len(moduleIDs) > 0 {
		if err := r.db.WithContext(ctx).
			Where("module_id IN ? AND deleted_at IS NULL", moduleIDs).
			Order("sort_order ASC").
			Find(&components).Error; err != nil {
			return nil, err
		}
	}

	completedSet := make(map[int64]struct{})
	if len(components) > 0 && userID > 0 {
		componentIDs := make([]int64, len(components))
		for i, c := range components {
			componentIDs[i] = c.ID
		}
		var completions []domain.ComponentCompletion
		if err := r.db.WithContext(ctx).
			Where("user_id = ? AND component_id IN ?", userID, componentIDs).
			Find(&completions).Error; err != nil {
			return nil, err
		}
		for _, cc := range completions {
			completedSet[cc.ComponentID] = struct{}{}
		}
	}

	byModule := make(map[int64][]domain.Component)
	for _, c := range components {
		byModule[c.ModuleID] = append(byModule[c.ModuleID], c)
	}

	moduleResponses := make([]domain.ModuleResponse, len(modules))
	for i, m := range modules {
		comps := byModule[m.ID]
		compResponses := make([]domain.ComponentResponse, len(comps))
		for j, c := range comps {
			_, done := completedSet[c.ID]
			compResponses[j] = domain.ComponentResponse{
				ID:          c.ID,
				ModuleID:    c.ModuleID,
				Type:        c.Type,
				Title:       c.Title,
				Status:      c.Status,
				SortOrder:   c.SortOrder,
				IsCompleted: &done,
				CreatedAt:   c.CreatedAt,
			}
		}
		moduleResponses[i] = domain.ModuleResponse{
			ID:          m.ID,
			CourseID:    m.CourseID,
			Title:       m.Title,
			Description: m.Description,
			SortOrder:   m.SortOrder,
			Components:  compResponses,
			CreatedAt:   m.CreatedAt,
		}
	}

	resp := courseToResponse(cr.Course, cr.CategoryName, len(modules), moduleResponses)
	return resp, nil
}

func (r *courseRepository) FindByLecturer(ctx context.Context, lecturerID int64, status string) ([]*domain.CourseResponse, error) {
	type row struct {
		domain.Course
		CategoryName string `gorm:"column:category_name"`
		ModuleCount  int    `gorm:"column:module_count"`
	}

	query := `
		SELECT c.*,
		       cat.name AS category_name,
		       (SELECT COUNT(*) FROM modules m
		        WHERE m.course_id = c.id AND m.deleted_at IS NULL) AS module_count
		FROM courses c
		JOIN categories cat ON cat.id = c.category_id
		WHERE c.lecturer_id = ? AND c.deleted_at IS NULL`
	args := []interface{}{lecturerID}
	if status != "" {
		query += " AND c.status = ?"
		args = append(args, status)
	}
	query += " ORDER BY c.created_at DESC"

	var rows []row
	if err := r.db.WithContext(ctx).Raw(query, args...).Scan(&rows).Error; err != nil {
		return nil, err
	}

	responses := make([]*domain.CourseResponse, len(rows))
	for i, rw := range rows {
		responses[i] = courseToResponse(rw.Course, rw.CategoryName, rw.ModuleCount, nil)
	}
	return responses, nil
}

func (r *courseRepository) FindTrending(ctx context.Context, category string) ([]*domain.CourseResponse, error) {
	cacheKey := "trending:all"
	if category != "" {
		cacheKey = "trending:" + category
	}

	if r.cache != nil {
		if raw, err := r.cache.Get(ctx, cacheKey); err == nil && raw != "" {
			var cached []*domain.CourseResponse
			if json.Unmarshal([]byte(raw), &cached) == nil {
				return cached, nil
			}
		}
	}

	type row struct {
		domain.Course
		CategoryName string `gorm:"column:category_name"`
		ModuleCount  int    `gorm:"column:module_count"`
	}

	query := `
		SELECT c.*,
		       cat.name AS category_name,
		       (SELECT COUNT(*) FROM modules m
		        WHERE m.course_id = c.id AND m.deleted_at IS NULL) AS module_count
		FROM courses c
		JOIN categories cat ON cat.id = c.category_id
		WHERE c.status = ? AND c.deleted_at IS NULL`
	args := []interface{}{domain.CourseStatusPublished}
	if category != "" {
		query += " AND c.category_id = (SELECT id FROM categories WHERE name = ? AND deleted_at IS NULL)"
		args = append(args, category)
	}
	query += " ORDER BY c.enrollment_count DESC LIMIT 10"

	var rows []row
	if err := r.db.WithContext(ctx).Raw(query, args...).Scan(&rows).Error; err != nil {
		return nil, err
	}

	courses := make([]*domain.CourseResponse, len(rows))
	for i, rw := range rows {
		courses[i] = courseToResponse(rw.Course, rw.CategoryName, rw.ModuleCount, nil)
	}

	if r.cache != nil {
		if data, err := json.Marshal(courses); err == nil {
			_ = r.cache.Set(ctx, cacheKey, string(data), 10*time.Minute)
		}
	}

	return courses, nil
}

func (r *courseRepository) FindPublished(ctx context.Context, limit int) ([]*domain.Course, error) {
	q := r.db.WithContext(ctx).
		Preload("Category").
		Where("status = ?", domain.CourseStatusPublished).
		Order("enrollment_count DESC, rating DESC")

	if limit > 0 {
		q = q.Limit(limit)
	}

	var courses []*domain.Course
	return courses, q.Find(&courses).Error
}

func (r *courseRepository) Search(ctx context.Context, query string) ([]*domain.CourseResponse, error) {
	type row struct {
		domain.Course
		CategoryName string `gorm:"column:category_name"`
		ModuleCount  int    `gorm:"column:module_count"`
	}

	var rows []row
	err := r.db.WithContext(ctx).Raw(`
		SELECT id, created_at, updated_at, deleted_at,
		       lecturer_id, lecturer_username, lecturer_profile_picture,
		       title, description, price, category_id,
		       level, thumbnail_url, status, rating, enrollment_count,
		       category_name, module_count
		FROM (
			SELECT
				c.id, c.created_at, c.updated_at, c.deleted_at,
				c.lecturer_id, c.lecturer_username, c.lecturer_profile_picture,
				c.title, c.description, c.price, c.category_id,
				c.level, c.thumbnail_url, c.status, c.rating, c.enrollment_count,
				cat.name AS category_name,
				(SELECT COUNT(*) FROM modules m
				 WHERE m.course_id = c.id AND m.deleted_at IS NULL) AS module_count,
				(coalesce(c.title, '') || ' ' || coalesce(c.description, '')) <@> to_bm25query(?, 'idx_courses_bm25') AS bm25_dist
			FROM courses c
			JOIN categories cat ON cat.id = c.category_id
			WHERE c.status = ?
			  AND c.deleted_at IS NULL
		) ranked
		WHERE bm25_dist < 0
		ORDER BY bm25_dist
		LIMIT 10
	`, query, domain.CourseStatusPublished).Scan(&rows).Error
	if err != nil {
		return nil, err
	}

	responses := make([]*domain.CourseResponse, len(rows))
	for i, rw := range rows {
		responses[i] = courseToResponse(rw.Course, rw.CategoryName, rw.ModuleCount, nil)
	}
	return responses, nil
}

func (r *courseRepository) IsEnrolled(ctx context.Context, userID int64, courseID int64) (bool, error) {
	var exists bool
	err := r.db.WithContext(ctx).Raw(`
		SELECT EXISTS(
			SELECT 1 FROM enrollments
			WHERE user_id = ? AND course_id = ?
		)
	`, userID, courseID).Scan(&exists).Error
	return exists, err
}

func (r *courseRepository) IncrementEnrollmentCount(ctx context.Context, courseID int64) error {
	return r.db.WithContext(ctx).
		Model(&domain.Course{}).
		Where("id = ?", courseID).
		UpdateColumn("enrollment_count", gorm.Expr("enrollment_count + 1")).
		Error
}

func (r *courseRepository) UpdateRating(ctx context.Context, courseID int64, avg float64) error {
	return r.db.WithContext(ctx).
		Model(&domain.Course{}).
		Where("id = ?", courseID).
		UpdateColumn("rating", avg).
		Error
}

func courseToResponse(c domain.Course, categoryName string, moduleCount int, modules []domain.ModuleResponse) *domain.CourseResponse {
	return &domain.CourseResponse{
		ID:                     c.ID,
		LecturerID:             c.LecturerID,
		LecturerUsername:       c.LecturerUsername,
		LecturerProfilePicture: c.LecturerProfilePicture,
		Title:                  c.Title,
		Description:            c.Description,
		Price:                  c.Price,
		Category:               domain.CategoryResponse{ID: c.CategoryID, Name: categoryName},
		Level:                  c.Level,
		ThumbnailURL:           c.ThumbnailURL,
		Status:                 c.Status,
		Rating:                 c.Rating,
		EnrollmentCount:        c.EnrollmentCount,
		ModuleCount:            moduleCount,
		Modules:                modules,
		CreatedAt:              c.CreatedAt,
		UpdatedAt:              c.UpdatedAt,
	}
}
