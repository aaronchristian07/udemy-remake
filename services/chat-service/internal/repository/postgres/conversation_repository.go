package postgres

import (
	"context"
	"errors"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/domain"
	"gorm.io/gorm"
)

type ConversationRepository struct {
	db *gorm.DB
}

func NewConversationRepository(db *gorm.DB) domain.ConversationRepository {
	return &ConversationRepository{db: db}
}

func (r *ConversationRepository) FindConversationsByUser(ctx context.Context, userID int64) ([]domain.Conversation, error) {
	var convs []domain.Conversation
	err := r.db.WithContext(ctx).
		Where("user_id = ?", userID).
		Order("last_message_at DESC NULLS LAST").
		Find(&convs).Error
	return convs, err
}

func (r *ConversationRepository) FindConversationsByLecturer(ctx context.Context, lecturerID int64) ([]domain.Conversation, error) {
	var convs []domain.Conversation
	err := r.db.WithContext(ctx).
		Where("lecturer_id = ?", lecturerID).
		Order("last_message_at DESC NULLS LAST").
		Find(&convs).Error
	return convs, err
}

func (r *ConversationRepository) FindConversationByID(ctx context.Context, id int64) (*domain.Conversation, error) {
	var conv domain.Conversation
	err := r.db.WithContext(ctx).First(&conv, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, domain.ErrNotFound
	}
	return &conv, err
}

func (r *ConversationRepository) FindConversation(ctx context.Context, userID, lecturerID, courseID int64) (*domain.Conversation, error) {
	var conv domain.Conversation
	err := r.db.WithContext(ctx).
		Where("user_id = ? AND lecturer_id = ? AND course_id = ?", userID, lecturerID, courseID).
		First(&conv).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	return &conv, err
}

func (r *ConversationRepository) InsertConversation(
	ctx context.Context,
	userID, lecturerID, courseID int64,
	courseTitle, lecturerUsername, lecturerProfilePicture,
	userUsername, userProfilePicture string,
) (*domain.Conversation, error) {
	conv := domain.Conversation{
		UserID:                 userID,
		LecturerID:             lecturerID,
		CourseID:               courseID,
		CourseTitle:            courseTitle,
		LecturerUsername:       lecturerUsername,
		LecturerProfilePicture: lecturerProfilePicture,
		UserUsername:           userUsername,
		UserProfilePicture:     userProfilePicture,
	}
	if err := r.db.WithContext(ctx).Create(&conv).Error; err != nil {
		return nil, err
	}
	return &conv, nil
}

func (r *ConversationRepository) UpdateLastMessage(ctx context.Context, convID int64, preview string, at time.Time) error {
	return r.db.WithContext(ctx).
		Model(&domain.Conversation{}).
		Where("id = ?", convID).
		Updates(map[string]any{
			"last_message_preview": preview,
			"last_message_at":      at,
		}).Error
}

func (r *ConversationRepository) IncrementUnreadCount(ctx context.Context, convID int64, recipientIsUser bool) error {
	col := "lecturer_unread_count"
	if recipientIsUser {
		col = "user_unread_count"
	}
	return r.db.WithContext(ctx).
		Model(&domain.Conversation{}).
		Where("id = ?", convID).
		UpdateColumn(col, gorm.Expr(col+" + 1")).Error
}

func (r *ConversationRepository) ResetUnreadCount(ctx context.Context, convID int64, callerIsUser bool) error {
	col := "lecturer_unread_count"
	if callerIsUser {
		col = "user_unread_count"
	}
	return r.db.WithContext(ctx).
		Model(&domain.Conversation{}).
		Where("id = ?", convID).
		UpdateColumn(col, 0).Error
}
