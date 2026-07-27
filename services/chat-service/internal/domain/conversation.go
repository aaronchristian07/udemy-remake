package domain

import (
	"context"
	"time"

	"gorm.io/gorm"
)

type Conversation struct {
	ID                     int64          `gorm:"primaryKey;autoIncrement"                              json:"id"`
	UserID                 int64          `gorm:"not null;index:idx_conv_user,priority:1"               json:"user_id"`
	LecturerID             int64          `gorm:"not null;index:idx_conv_lecturer,priority:1"           json:"lecturer_id"`
	CourseID               int64          `gorm:"not null"                                              json:"course_id"`
	CourseTitle            string         `gorm:"not null;default:''"                                   json:"course_title"`
	LecturerUsername       string         `gorm:"not null;default:''"                                   json:"lecturer_username"`
	LecturerProfilePicture string         `gorm:"not null;default:''"                                   json:"lecturer_profile_picture"`
	UserUsername           string         `gorm:"not null;default:''"                                   json:"user_username"`
	UserProfilePicture     string         `gorm:"not null;default:''"                                   json:"user_profile_picture"`
	LastMessagePreview     string         `gorm:"not null;default:''"                                   json:"last_message_preview"`
	LastMessageAt          *time.Time     `gorm:"index:idx_conv_user,priority:2;index:idx_conv_lecturer,priority:2" json:"last_message_at"`
	UserUnreadCount        int            `gorm:"not null;default:0"                                    json:"user_unread_count"`
	LecturerUnreadCount    int            `gorm:"not null;default:0"                                    json:"lecturer_unread_count"`
	CreatedAt              time.Time      `gorm:"autoCreateTime"                                        json:"created_at"`
	UpdatedAt              time.Time      `gorm:"autoUpdateTime"                                        json:"updated_at"`
	DeletedAt              gorm.DeletedAt `gorm:"index"                                                 json:"-"`

	Messages []Message `gorm:"foreignKey:ConversationID;constraint:OnDelete:CASCADE" json:"-"`
}

func (Conversation) TableName() string { return "conversations" }

type ChatUsecase interface {
	ListContacts(ctx context.Context, userID int64, role string) ([]Conversation, error)
	StartConversation(ctx context.Context, userID, lecturerID, courseID int64) (*Conversation, error)
	GetMessages(ctx context.Context, convID, requesterID, before int64, limit int) ([]Message, bool, int64, error)
	HandleMessage(ctx context.Context, senderID int64, raw []byte) error
	MarkRead(ctx context.Context, convID, callerID int64) error
}

type ConversationRepository interface {
	FindConversationsByUser(ctx context.Context, userID int64) ([]Conversation, error)
	FindConversationsByLecturer(ctx context.Context, lecturerID int64) ([]Conversation, error)
	FindConversationByID(ctx context.Context, id int64) (*Conversation, error)
	FindConversation(ctx context.Context, userID, lecturerID, courseID int64) (*Conversation, error)
	InsertConversation(ctx context.Context, userID, lecturerID, courseID int64, courseTitle, lecturerUsername, lecturerProfilePicture, userUsername, userProfilePicture string) (*Conversation, error)
	UpdateLastMessage(ctx context.Context, convID int64, preview string, at time.Time) error
	IncrementUnreadCount(ctx context.Context, convID int64, recipientIsUser bool) error
	ResetUnreadCount(ctx context.Context, convID int64, callerIsUser bool) error
}
