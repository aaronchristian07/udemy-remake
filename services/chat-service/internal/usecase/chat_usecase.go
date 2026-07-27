package usecase

import (
	"context"
	"encoding/json"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/domain"
)

type Hub interface {
	SendTo(userID int64, msg *domain.Message)
}

type ChatUsecase struct {
	convRepo     domain.ConversationRepository
	msgRepo      domain.MessageRepository
	authClient   domain.AuthClient
	courseClient domain.CourseClient
	hub          Hub
}

func NewChatUsecase(
	convRepo domain.ConversationRepository,
	msgRepo domain.MessageRepository,
	authClient domain.AuthClient,
	courseClient domain.CourseClient,
	hub Hub,
) domain.ChatUsecase {
	return &ChatUsecase{
		convRepo:     convRepo,
		msgRepo:      msgRepo,
		authClient:   authClient,
		courseClient: courseClient,
		hub:          hub,
	}
}

func (u *ChatUsecase) ListContacts(ctx context.Context, userID int64, role string) ([]domain.Conversation, error) {
	if role == "lecturer" {
		return u.convRepo.FindConversationsByLecturer(ctx, userID)
	}
	return u.convRepo.FindConversationsByUser(ctx, userID)
}

func (u *ChatUsecase) StartConversation(ctx context.Context, userID, lecturerID, courseID int64) (*domain.Conversation, error) {
	enrolled, err := u.courseClient.CheckEnrollment(ctx, userID, courseID)
	if err != nil {
		return nil, err
	}
	if !enrolled {
		return nil, domain.ErrNotEnrolled
	}

	existing, err := u.convRepo.FindConversation(ctx, userID, lecturerID, courseID)
	if err == nil && existing != nil {
		return existing, nil
	}

	summary, err := u.courseClient.GetCourseSummary(ctx, courseID)
	if err != nil {
		return nil, err
	}

	lecturer, err := u.authClient.FindUserByID(ctx, lecturerID)
	if err != nil {
		return nil, err
	}

	student, err := u.authClient.FindUserByID(ctx, userID)
	if err != nil {
		return nil, err
	}

	return u.convRepo.InsertConversation(ctx, userID, lecturerID, courseID,
		summary.Title, lecturer.Username, lecturer.ProfilePicture,
		student.Username, student.ProfilePicture)
}

func (u *ChatUsecase) GetMessages(ctx context.Context, convID, requesterID, before int64, limit int) ([]domain.Message, bool, int64, error) {
	conv, err := u.convRepo.FindConversationByID(ctx, convID)
	if err != nil {
		return nil, false, 0, domain.ErrNotFound
	}
	if conv.UserID != requesterID && conv.LecturerID != requesterID {
		return nil, false, 0, domain.ErrForbidden
	}

	if limit <= 0 || limit > 50 {
		limit = 20
	}

	msgs, err := u.msgRepo.FindByConversation(ctx, convID, before, limit+1)
	if err != nil {
		return nil, false, 0, err
	}

	hasMore := len(msgs) > limit
	if hasMore {
		msgs = msgs[:limit]
	}

	var nextCursor int64
	if hasMore && len(msgs) > 0 {
		nextCursor = msgs[len(msgs)-1].ID
	}

	return msgs, hasMore, nextCursor, nil
}

func (u *ChatUsecase) HandleMessage(ctx context.Context, senderID int64, raw []byte) error {
	var in domain.InboundMessage
	if err := json.Unmarshal(raw, &in); err != nil {
		return err
	}
	if in.Body == "" {
		return nil
	}

	conv, err := u.convRepo.FindConversationByID(ctx, in.ConversationID)
	if err != nil {
		return domain.ErrNotFound
	}
	if conv.UserID != senderID && conv.LecturerID != senderID {
		return domain.ErrForbidden
	}

	msg, err := u.msgRepo.InsertMessage(ctx, in.ConversationID, senderID, in.Body)
	if err != nil {
		return err
	}

	_ = u.convRepo.UpdateLastMessage(ctx, in.ConversationID, truncate(in.Body, 80), time.Now())

	recipientIsUser := senderID == conv.LecturerID
	_ = u.convRepo.IncrementUnreadCount(ctx, in.ConversationID, recipientIsUser)

	recipientID := conv.LecturerID
	if senderID == conv.LecturerID {
		recipientID = conv.UserID
	}
	u.hub.SendTo(recipientID, msg)
	u.hub.SendTo(senderID, msg)
	return nil
}

func (u *ChatUsecase) MarkRead(ctx context.Context, convID, callerID int64) error {
	conv, err := u.convRepo.FindConversationByID(ctx, convID)
	if err != nil {
		return domain.ErrNotFound
	}
	if conv.UserID != callerID && conv.LecturerID != callerID {
		return domain.ErrForbidden
	}
	callerIsUser := conv.UserID == callerID
	return u.convRepo.ResetUnreadCount(ctx, convID, callerIsUser)
}

func truncate(s string, maxLen int) string {
	runes := []rune(s)
	if len(runes) <= maxLen {
		return s
	}
	return string(runes[:maxLen]) + "…"
}
