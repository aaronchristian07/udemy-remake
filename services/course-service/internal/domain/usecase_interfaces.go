package domain

import (
	"context"
	"io"
)

type CourseUsecase interface {
	Create(ctx context.Context, course *Course) error
	Update(ctx context.Context, course *Course, lecturerID int64) error
	GetByID(ctx context.Context, courseID int64, userID int64, role string) (*CourseResponse, error)
	GetMine(ctx context.Context, lecturerID int64, status string) ([]*CourseResponse, error)
	GetByLecturerID(ctx context.Context, lecturerID int64) ([]*CourseResponse, error)
	GetTrending(ctx context.Context, category string) ([]*CourseResponse, error)
	ListPublished(ctx context.Context, limit int) ([]*Course, error)
	Search(ctx context.Context, query string) ([]*CourseResponse, error)
	GetCategories(ctx context.Context) ([]*Category, error)
	CreateCategory(ctx context.Context, name string) (*Category, error)
	GetCourseSummary(ctx context.Context, courseID int64) (*CourseResponse, error)
}

type ModuleUsecase interface {
	CreateModule(ctx context.Context, module *Module, lecturerID int64) error
	UpdateModule(ctx context.Context, module *Module, lecturerID int64) error
	ReorderModules(ctx context.Context, courseID int64, moduleIDs []int64, lecturerID int64) error
	GetModuleByID(ctx context.Context, moduleID int64) (*Module, error)
}

type ComponentUsecase interface {
	CreateShell(ctx context.Context, component *Component, courseID int64, lecturerID int64) error
	MarkComplete(ctx context.Context, componentID int64, userID int64) error
	UpsertRating(ctx context.Context, courseID int64, userID int64, stars int) error
	UpdateStatus(ctx context.Context, componentID int64, status ComponentStatus) error
}

type EnrollmentUsecase interface {
	GetEnrolledCourses(ctx context.Context, userID int64, status string) ([]*CourseProgressResponse, error)
	GrantEnrollment(ctx context.Context, userID int64, courseID int64, transactionID string) (int64, error)
	CheckEnrollment(ctx context.Context, userID int64, courseID int64) (bool, error)
	GetUserCourseStats(ctx context.Context, userID int64) (enrolledCount int64, completedCount int64, err error)
}

type QuizUsecase interface {
	UpsertQuiz(ctx context.Context, componentID int64, courseID int64, lecturerID int64, questions []QuizQuestionInput) error
	GetQuiz(ctx context.Context, componentID int64, userID int64, role string) ([]*QuizQuestion, error)
	SubmitQuiz(ctx context.Context, componentID int64, userID int64, answers []QuizAnswer) (*QuizSubmitResponse, error)
}

type DocumentUsecase interface {
	UploadDocument(
		ctx context.Context,
		componentID int64,
		courseID int64,
		moduleID int64,
		lecturerID int64,
		filename string,
		body io.Reader,
		size int64,
		contentType string,
	) (string, error)

	DownloadDocument(
		ctx context.Context,
		componentID, courseID, moduleID, userID int64, role string,
	) (io.ReadCloser, int64, string, string, error)

	GetDocumentURL(ctx context.Context,
		componentID int64,
		courseID int64,
		moduleID int64,
		userID int64,
		role string,
	) (string, string, error)

	RetryPendingEmbeddings(ctx context.Context)
}

type VideoUsecase interface {
	InitiateUpload(
		ctx context.Context,
		componentID int64,
		courseID int64,
		lecturerID int64,
		file io.Reader,
		size int64,
	) (string, error)

	GetComponentStatus(ctx context.Context, componentID int64, lecturerID int64) (ComponentStatus, error)

	GetMasterPlaylist(
		ctx context.Context,
		componentID int64,
		userID int64,
		role string,
	) (string, error)

	GetSignedSegmentURL(
		ctx context.Context,
		componentID int64,
		userID int64,
		role string,
		quality string,
		segment string,
	) (string, error)

	GetSignedPlaylistURL(
		ctx context.Context,
		componentID int64,
		userID int64,
		role string,
		quality string,
	) (string, error)
}
