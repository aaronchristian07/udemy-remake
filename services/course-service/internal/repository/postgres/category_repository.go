package postgres

import (
	"context"

	"gorm.io/gorm"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
)

type categoryRepository struct {
	db *gorm.DB
}

func NewCategoryRepository(db *gorm.DB) domain.CategoryRepository {
	return &categoryRepository{db: db}
}

func (r *categoryRepository) FindAll(ctx context.Context) ([]*domain.Category, error) {
	var categories []*domain.Category
	return categories, r.db.WithContext(ctx).Order("name ASC").Find(&categories).Error
}

func (r *categoryRepository) Insert(ctx context.Context, category *domain.Category) error {
	err := r.db.WithContext(ctx).Create(category).Error
	if isDuplicateError(err) {
		return domain.ErrDuplicate
	}
	return err
}
