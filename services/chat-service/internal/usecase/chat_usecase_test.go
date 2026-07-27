package usecase_test

import (
	"context"
	"encoding/json"
	"testing"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/domain"
	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/usecase"
	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/usecase/mocks"
)

func newUC(
	convRepo domain.ConversationRepository,
	msgRepo domain.MessageRepository,
	auth domain.AuthClient,
	course domain.CourseClient,
	hub usecase.Hub,
) domain.ChatUsecase {
	return usecase.NewChatUsecase(convRepo, msgRepo, auth, course, hub)
}

func TestListContacts_User(t *testing.T) {
	want := []domain.Conversation{{ID: 1, UserID: 10, LecturerID: 20}}
	convRepo := &mocks.MockConversationRepo{ConvsByUser: want}
	uc := newUC(convRepo, &mocks.MockMessageRepo{}, &mocks.MockAuthClient{}, &mocks.MockCourseClient{}, &mocks.MockHub{})

	got, err := uc.ListContacts(context.Background(), 10, "user")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(got) != 1 || got[0].ID != 1 {
		t.Errorf("unexpected contacts: %+v", got)
	}
}

func TestListContacts_Lecturer(t *testing.T) {
	want := []domain.Conversation{{ID: 2, LecturerID: 20, UserID: 10}}
	convRepo := &mocks.MockConversationRepo{ConvsByLecturer: want}
	uc := newUC(convRepo, &mocks.MockMessageRepo{}, &mocks.MockAuthClient{}, &mocks.MockCourseClient{}, &mocks.MockHub{})

	got, err := uc.ListContacts(context.Background(), 20, "lecturer")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(got) != 1 || got[0].ID != 2 {
		t.Errorf("unexpected contacts: %+v", got)
	}
}

func TestStartConversation_EnrollmentGate_NotEnrolled(t *testing.T) {
	courseClient := &mocks.MockCourseClient{Enrolled: false}
	uc := newUC(&mocks.MockConversationRepo{}, &mocks.MockMessageRepo{}, &mocks.MockAuthClient{}, courseClient, &mocks.MockHub{})

	_, err := uc.StartConversation(context.Background(), 10, 20, 99)
	if err != domain.ErrNotEnrolled {
		t.Errorf("expected ErrNotEnrolled, got: %v", err)
	}
}

func TestStartConversation_Idempotent_ReturnsExisting(t *testing.T) {
	existing := &domain.Conversation{ID: 42, UserID: 10, LecturerID: 20, CourseID: 99}
	convRepo := &mocks.MockConversationRepo{FindConvResult: existing}
	courseClient := &mocks.MockCourseClient{Enrolled: true}
	uc := newUC(convRepo, &mocks.MockMessageRepo{}, &mocks.MockAuthClient{}, courseClient, &mocks.MockHub{})

	got, err := uc.StartConversation(context.Background(), 10, 20, 99)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if got.ID != 42 {
		t.Errorf("expected existing conversation ID=42, got %d", got.ID)
	}
}

func TestStartConversation_CreatesNew(t *testing.T) {
	convRepo := &mocks.MockConversationRepo{FindConvResult: nil}
	courseClient := &mocks.MockCourseClient{
		Enrolled:      true,
		CourseSummary: &domain.CourseSummary{CourseID: 99, Title: "Go Fundamentals"},
	}
	authClient := &mocks.MockAuthClient{
		UserSummary: &domain.UserSummary{UserID: 20, Username: "prof_alice", ProfilePicture: "pic.jpg"},
	}
	hub := &mocks.MockHub{}
	uc := newUC(convRepo, &mocks.MockMessageRepo{}, authClient, courseClient, hub)

	got, err := uc.StartConversation(context.Background(), 10, 20, 99)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if got.UserID != 10 || got.LecturerID != 20 {
		t.Errorf("unexpected conversation: %+v", got)
	}
}

func TestGetMessages_Forbidden_NotParty(t *testing.T) {
	conv := &domain.Conversation{ID: 1, UserID: 10, LecturerID: 20}
	convRepo := &mocks.MockConversationRepo{ConvByID: conv}
	uc := newUC(convRepo, &mocks.MockMessageRepo{}, &mocks.MockAuthClient{}, &mocks.MockCourseClient{}, &mocks.MockHub{})

	_, _, _, err := uc.GetMessages(context.Background(), 1, 99, 0, 20)
	if err != domain.ErrForbidden {
		t.Errorf("expected ErrForbidden, got: %v", err)
	}
}

func TestGetMessages_HasMore(t *testing.T) {
	conv := &domain.Conversation{ID: 1, UserID: 10, LecturerID: 20}
	msgs := make([]domain.Message, 21)
	for i := range msgs {
		msgs[i] = domain.Message{ID: int64(21 - i), ConversationID: 1, SenderID: 10, Body: "msg", CreatedAt: time.Now()}
	}
	convRepo := &mocks.MockConversationRepo{ConvByID: conv}
	msgRepo := &mocks.MockMessageRepo{Messages: msgs}
	uc := newUC(convRepo, msgRepo, &mocks.MockAuthClient{}, &mocks.MockCourseClient{}, &mocks.MockHub{})

	result, hasMore, cursor, err := uc.GetMessages(context.Background(), 1, 10, 0, 20)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !hasMore {
		t.Error("expected hasMore=true")
	}
	if len(result) != 20 {
		t.Errorf("expected 20 messages, got %d", len(result))
	}
	if cursor == 0 {
		t.Error("expected non-zero cursor")
	}
}

func TestGetMessages_NoMore(t *testing.T) {
	conv := &domain.Conversation{ID: 1, UserID: 10, LecturerID: 20}
	msgs := []domain.Message{
		{ID: 5, ConversationID: 1, SenderID: 10, Body: "hi", CreatedAt: time.Now()},
	}
	convRepo := &mocks.MockConversationRepo{ConvByID: conv}
	msgRepo := &mocks.MockMessageRepo{Messages: msgs}
	uc := newUC(convRepo, msgRepo, &mocks.MockAuthClient{}, &mocks.MockCourseClient{}, &mocks.MockHub{})

	result, hasMore, _, err := uc.GetMessages(context.Background(), 1, 10, 0, 20)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if hasMore {
		t.Error("expected hasMore=false")
	}
	if len(result) != 1 {
		t.Errorf("expected 1 message, got %d", len(result))
	}
}

func TestHandleMessage_PersistsAndPushes(t *testing.T) {
	conv := &domain.Conversation{ID: 1, UserID: 10, LecturerID: 20}
	convRepo := &mocks.MockConversationRepo{ConvByID: conv}
	msgRepo := &mocks.MockMessageRepo{}
	hub := &mocks.MockHub{}
	uc := newUC(convRepo, msgRepo, &mocks.MockAuthClient{}, &mocks.MockCourseClient{}, hub)

	raw, _ := json.Marshal(domain.InboundMessage{ConversationID: 1, Body: "hello"})
	err := uc.HandleMessage(context.Background(), 10, raw)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(hub.SentTo) != 2 {
		t.Errorf("expected 2 SendTo calls, got %d", len(hub.SentTo))
	}
}

func TestHandleMessage_Forbidden_NotParty(t *testing.T) {
	conv := &domain.Conversation{ID: 1, UserID: 10, LecturerID: 20}
	convRepo := &mocks.MockConversationRepo{ConvByID: conv}
	uc := newUC(convRepo, &mocks.MockMessageRepo{}, &mocks.MockAuthClient{}, &mocks.MockCourseClient{}, &mocks.MockHub{})

	raw, _ := json.Marshal(domain.InboundMessage{ConversationID: 1, Body: "hack"})
	err := uc.HandleMessage(context.Background(), 99 /*not a party*/, raw)
	if err != domain.ErrForbidden {
		t.Errorf("expected ErrForbidden, got: %v", err)
	}
}

func TestHandleMessage_EmptyBodyIsNoop(t *testing.T) {
	convRepo := &mocks.MockConversationRepo{}
	hub := &mocks.MockHub{}
	uc := newUC(convRepo, &mocks.MockMessageRepo{}, &mocks.MockAuthClient{}, &mocks.MockCourseClient{}, hub)

	raw, _ := json.Marshal(domain.InboundMessage{ConversationID: 1, Body: ""})
	err := uc.HandleMessage(context.Background(), 10, raw)
	if err != nil {
		t.Fatalf("unexpected error for empty body: %v", err)
	}
	if len(hub.SentTo) != 0 {
		t.Error("no message should be sent for empty body")
	}
}

func TestHandleMessage_InvalidJSON(t *testing.T) {
	uc := newUC(&mocks.MockConversationRepo{}, &mocks.MockMessageRepo{}, &mocks.MockAuthClient{}, &mocks.MockCourseClient{}, &mocks.MockHub{})
	err := uc.HandleMessage(context.Background(), 10, []byte("not json"))
	if err == nil {
		t.Error("expected error for invalid JSON")
	}
}
