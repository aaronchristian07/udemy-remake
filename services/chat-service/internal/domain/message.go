package domain

import (
	"context"
	"time"

	"gorm.io/gorm"
)

type Message struct {
	ID             int64          `gorm:"primaryKey;autoIncrement"                                      json:"id"`
	ConversationID int64          `gorm:"not null;index:idx_msg_conv,priority:1"                        json:"conversation_id"`
	SenderID       int64          `gorm:"not null"                                                      json:"sender_id"`
	Body           string         `gorm:"not null;check:body <> ''"                                     json:"body"`
	CreatedAt      time.Time      `gorm:"autoCreateTime;index:idx_msg_conv,priority:2,sort:desc"        json:"created_at"`
	UpdatedAt      time.Time      `gorm:"autoUpdateTime"                                                json:"-"`
	DeletedAt      gorm.DeletedAt `gorm:"index"                                                         json:"-"`
}

type MessageRepository interface {
	FindByConversation(ctx context.Context, convID, before int64, limit int) ([]Message, error)
	InsertMessage(ctx context.Context, convID, senderID int64, body string) (*Message, error)
}
