package postgres

import (
	"context"

	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/domain"
	"gorm.io/gorm"
)

type MessageRepository struct {
	db *gorm.DB
}

func NewMessageRepository(db *gorm.DB) domain.MessageRepository {
	return &MessageRepository{db: db}
}

func (r *MessageRepository) FindByConversation(ctx context.Context, convID, before int64, limit int) ([]domain.Message, error) {
	var msgs []domain.Message
	q := r.db.WithContext(ctx).
		Where("conversation_id = ?", convID).
		Order("id DESC").
		Limit(limit)

	if before > 0 {
		q = q.Where("id < ?", before)
	}

	err := q.Find(&msgs).Error
	return msgs, err
}

func (r *MessageRepository) InsertMessage(ctx context.Context, convID, senderID int64, body string) (*domain.Message, error) {
	msg := domain.Message{
		ConversationID: convID,
		SenderID:       senderID,
		Body:           body,
	}
	if err := r.db.WithContext(ctx).Create(&msg).Error; err != nil {
		return nil, err
	}
	return &msg, nil
}
