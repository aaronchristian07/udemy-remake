package postgres

import (
	"context"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
	"gorm.io/gorm"
)

type cartRepository struct {
	db *gorm.DB
}

func NewCartRepository(db *gorm.DB) domain.CartRepository {
	return &cartRepository{db: db}
}

func (r *cartRepository) FindByUserID(ctx context.Context, userID int64) ([]domain.CartItem, error) {
	var items []domain.CartItem
	if err := r.db.WithContext(ctx).
		Where("user_id = ?", userID).
		Order("added_at ASC").
		Find(&items).Error; err != nil {
		return nil, err
	}
	return items, nil
}

func (r *cartRepository) Upsert(ctx context.Context, item domain.CartItem) error {
	return r.db.WithContext(ctx).Exec(`
		INSERT INTO cart_items (user_id, course_id, title, thumbnail_url, price, added_at)
		VALUES (?, ?, ?, ?, ?, NOW())
		ON CONFLICT (user_id, course_id) DO NOTHING`,
		item.UserID, item.CourseID, item.Title, item.ThumbnailURL, item.Price,
	).Error
}

func (r *cartRepository) DeleteItem(ctx context.Context, userID, courseID int64) error {
	return r.db.WithContext(ctx).
		Where("user_id = ? AND course_id = ?", userID, courseID).
		Delete(&domain.CartItem{}).Error
}

func (r *cartRepository) DeleteByUserAndCourses(ctx context.Context, userID int64, courseIDs []int64) error {
	return r.db.WithContext(ctx).
		Where("user_id = ? AND course_id IN ?", userID, courseIDs).
		Delete(&domain.CartItem{}).Error
}
