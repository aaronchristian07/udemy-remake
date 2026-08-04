package repository

import (
	"context"
	"errors"
	"fmt"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"

	"gorm.io/gorm"
)

type userRepository struct {
	db *gorm.DB
}

func NewUserRepository(db *gorm.DB) domain.UserRepository {
	return &userRepository{db: db}
}

func (r *userRepository) CreateUser(ctx context.Context, user *domain.User) error {
	if err := r.db.WithContext(ctx).Create(user).Error; err != nil {
		return fmt.Errorf("failed to create user: %w", err)
	}
	return nil
}

func (r *userRepository) FindByEmailOrUsername(ctx context.Context, identifier string) (*domain.User, error) {
	var user domain.User
	err := r.db.WithContext(ctx).
		Where("email = ? OR username = ?", identifier, identifier).
		First(&user).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("failed to find user: %w", err)
	}
	return &user, nil
}

func (r *userRepository) FindByID(ctx context.Context, id int64) (*domain.User, error) {
	var user domain.User
	err := r.db.WithContext(ctx).First(&user, "id = ?", id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("failed to find user: %w", err)
	}
	return &user, nil
}

func (r *userRepository) FindByGoogleID(ctx context.Context, googleID string) (*domain.User, error) {
	var user domain.User
	err := r.db.WithContext(ctx).Where("google_id = ?", googleID).First(&user).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("failed to find user by google id: %w", err)
	}
	return &user, nil
}

func (r *userRepository) UpsertGoogleUser(ctx context.Context, user *domain.User) error {
	err := r.db.WithContext(ctx).Raw(`
		INSERT INTO users (username, email, google_id, role, is_verified, profile_picture, created_at)
		VALUES (?, ?, ?, ?, true, ?, NOW())
		ON CONFLICT (google_id) DO UPDATE
		  SET email           = EXCLUDED.email,
		      profile_picture = EXCLUDED.profile_picture
		RETURNING id`,
		user.Username, user.Email, user.GoogleID, user.Role, user.ProfilePicture,
	).Scan(&user.ID).Error
	if err != nil {
		return fmt.Errorf("failed to upsert google user: %w", err)
	}
	return nil
}

func (r *userRepository) MarkVerified(ctx context.Context, email string) error {
	err := r.db.WithContext(ctx).
		Model(&domain.User{}).
		Where("email = ?", email).
		Update("is_verified", true).Error
	if err != nil {
		return fmt.Errorf("failed to mark user verified: %w", err)
	}
	return nil
}

func (r *userRepository) UpdatePassword(ctx context.Context, email, hash string) error {
	err := r.db.WithContext(ctx).
		Model(&domain.User{}).
		Where("email = ?", email).
		Update("password", hash).Error
	if err != nil {
		return fmt.Errorf("failed to update password: %w", err)
	}
	return nil
}

func (r *userRepository) UpdateProfile(ctx context.Context, userID int64, updates map[string]interface{}) error {
	err := r.db.WithContext(ctx).
		Model(&domain.User{}).
		Where("id = ?", userID).
		Updates(updates).Error
	if err != nil {
		return fmt.Errorf("failed to update profile: %w", err)
	}
	return nil
}
