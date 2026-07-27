package domain

import "time"

type InboundMessage struct {
	ConversationID int64  `json:"conversation_id"`
	Body           string `json:"body"`
}

type OutboundMessage struct {
	Type           string    `json:"type"`
	ConversationID int64     `json:"conversation_id"`
	ID             int64     `json:"id"`
	SenderID       int64     `json:"sender_id"`
	Body           string    `json:"body"`
	CreatedAt      time.Time `json:"created_at"`
}

type StartConversationRequest struct {
	LecturerID int64 `json:"lecturer_id" binding:"required"`
	CourseID   int64 `json:"course_id"   binding:"required"`
}

type ContactResponse struct {
	ConversationID        int64      `json:"conversation_id"`
	CounterpartUserID     int64      `json:"counterpart_user_id"`
	CounterpartUsername   string     `json:"counterpart_username"`
	CounterpartProfilePic string     `json:"counterpart_profile_picture"`
	CourseID              int64      `json:"course_id"`
	CourseTitle           string     `json:"course_title"`
	LastMessagePreview    string     `json:"last_message_preview"`
	LastMessageAt         *time.Time `json:"last_message_at"`
	UnreadCount           int        `json:"unread_count"`
}

type MessageItem struct {
	ID        int64     `json:"id"`
	SenderID  int64     `json:"sender_id"`
	Body      string    `json:"body"`
	CreatedAt time.Time `json:"created_at"`
}

type MessageListResponse struct {
	Messages   []MessageItem `json:"messages"`
	HasMore    bool          `json:"has_more"`
	NextCursor int64         `json:"next_cursor"`
}
