package mocks

import (
	"context"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/domain"
	authpb "github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/pb/auth"
)

type MockConversationRepo struct {
	ConvsByUser     []domain.Conversation
	ConvsByLecturer []domain.Conversation
	ConvByID        *domain.Conversation
	FindConvResult  *domain.Conversation
	InsertedConv    *domain.Conversation

	FindConvByIDErr error
	FindConvErr     error
	InsertErr       error
	UpdateErr       error
}

func (m *MockConversationRepo) FindConversationsByUser(_ context.Context, _ int64) ([]domain.Conversation, error) {
	return m.ConvsByUser, nil
}
func (m *MockConversationRepo) FindConversationsByLecturer(_ context.Context, _ int64) ([]domain.Conversation, error) {
	return m.ConvsByLecturer, nil
}
func (m *MockConversationRepo) FindConversationByID(_ context.Context, _ int64) (*domain.Conversation, error) {
	return m.ConvByID, m.FindConvByIDErr
}
func (m *MockConversationRepo) FindConversation(_ context.Context, _, _, _ int64) (*domain.Conversation, error) {
	return m.FindConvResult, m.FindConvErr
}
func (m *MockConversationRepo) InsertConversation(_ context.Context, userID, lecturerID, courseID int64, courseTitle, lecturerUsername, lecturerProfilePicture, userUsername, userProfilePicture string) (*domain.Conversation, error) {
	if m.InsertErr != nil {
		return nil, m.InsertErr
	}
	if m.InsertedConv != nil {
		return m.InsertedConv, nil
	}
	return &domain.Conversation{
		ID:               1,
		UserID:           userID,
		LecturerID:       lecturerID,
		CourseID:         courseID,
		CourseTitle:      courseTitle,
		LecturerUsername: lecturerUsername,
		UserUsername:     userUsername,
		CreatedAt:        time.Now(),
	}, nil
}
func (m *MockConversationRepo) UpdateLastMessage(_ context.Context, _ int64, _ string, _ time.Time) error {
	return m.UpdateErr
}
func (m *MockConversationRepo) IncrementUnreadCount(ctx context.Context, convID int64, recipientIsUser bool) error {
	return m.UpdateErr
}
func (m *MockConversationRepo) ResetUnreadCount(_ context.Context, _ int64, _ bool) error {
	return m.UpdateErr
}

type MockMessageRepo struct {
	Messages  []domain.Message
	Inserted  *domain.Message
	InsertErr error
	FindErr   error
}

func (m *MockMessageRepo) FindByConversation(_ context.Context, _, _ int64, _ int) ([]domain.Message, error) {
	return m.Messages, m.FindErr
}
func (m *MockMessageRepo) InsertMessage(_ context.Context, convID, senderID int64, body string) (*domain.Message, error) {
	if m.InsertErr != nil {
		return nil, m.InsertErr
	}
	if m.Inserted != nil {
		return m.Inserted, nil
	}
	return &domain.Message{
		ID:             1,
		ConversationID: convID,
		SenderID:       senderID,
		Body:           body,
		CreatedAt:      time.Now(),
	}, nil
}

type MockAuthClient struct {
	ValidUserID int64
	ValidRole   string
	ValidJTI    string
	ValidResult bool
	ValidErr    error

	UserSummary *domain.UserSummary
	UserErr     error
}

func (m *MockAuthClient) ValidateToken(ctx context.Context, accessToken string) (*authpb.ValidateTokenResponse, error) {
	return &authpb.ValidateTokenResponse{
		UserId: m.ValidUserID,
		Role:   m.ValidRole,
		Jti:    m.ValidJTI,
		Valid:  m.ValidResult,
	}, m.ValidErr
}
func (m *MockAuthClient) FindUserByID(ctx context.Context, userID int64) (domain.UserSummary, error) {
	return *m.UserSummary, m.UserErr
}

//	func (m *MockAuthClient) ValidateToken(_ context.Context, _ string) (int64, string, string, bool, error) {
//		return m.ValidUserID, m.ValidRole, m.ValidJTI, m.ValidResult, m.ValidErr
//	}
// func (m *MockAuthClient) FindUserByID(_ context.Context, _ int64) (*domain.UserSummary, error) {
// 	return m.UserSummary, m.UserErr
// }

type MockCourseClient struct {
	Enrolled      bool
	EnrollErr     error
	CourseSummary *domain.CourseSummary
	SummaryErr    error
}

func (m *MockCourseClient) CheckEnrollment(ctx context.Context, userID, courseID int64) (bool, error) {
	return m.Enrolled, m.EnrollErr
}
func (m *MockCourseClient) GetCourseSummary(ctx context.Context, courseID int64) (domain.CourseSummary, error) {
	return *m.CourseSummary, m.SummaryErr
}

// func (m *MockCourseClient) GetCourseSummary(ctx context.Context, courseID int64) (domain.CourseSummary, error) {
// 	return *m.CourseSummary, m.SummaryErr
// }

// func (m *MockCourseClient) CheckEnrollment(_ context.Context, _, _ int64) (bool, error) {
// 	return m.Enrolled, m.EnrollErr
// }
// func (m *MockCourseClient) GetCourseSummary(_ context.Context, _ int64) (*domain.CourseSummary, error) {
// 	return m.CourseSummary, m.SummaryErr
// }

type MockHub struct {
	SentTo  []int64
	SentMsg []*domain.Message
}

func (m *MockHub) SendTo(userID int64, msg *domain.Message) {
	m.SentTo = append(m.SentTo, userID)
	m.SentMsg = append(m.SentMsg, msg)
}
