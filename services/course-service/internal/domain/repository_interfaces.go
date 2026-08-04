package domain

import (
	"context"
)

type CourseRepository interface {
	Insert(ctx context.Context, course *Course) error
	Update(ctx context.Context, course *Course) error
	FindByIDCatalog(ctx context.Context, id int64) (*CourseResponse, error)
	FindByIDWithModules(ctx context.Context, id, userID int64) (*CourseResponse, error)
	FindByLecturer(ctx context.Context, lecturerID int64, status string) ([]*CourseResponse, error)
	FindTrending(ctx context.Context, category string) ([]*CourseResponse, error)
	FindPublished(ctx context.Context, limit int) ([]*Course, error)
	Search(ctx context.Context, query string) ([]*CourseResponse, error)
	IsEnrolled(ctx context.Context, userID int64, courseID int64) (bool, error)
	IncrementEnrollmentCount(ctx context.Context, courseID int64) error
	UpdateRating(ctx context.Context, courseID int64, avg float64) error
}

type CategoryRepository interface {
	FindAll(ctx context.Context) ([]*Category, error)
	Insert(ctx context.Context, category *Category) error
}

type ModuleRepository interface {
	Insert(ctx context.Context, module *Module) error
	Update(ctx context.Context, module *Module) error
	Reorder(ctx context.Context, courseID int64, moduleIDs []int64) error
	FindByID(ctx context.Context, id int64) (*Module, error)
}

type ComponentRepository interface {
	Insert(ctx context.Context, component *Component) error
	FindByIDWithModule(ctx context.Context, id int64) (*Component, *Module, error)
	FindByModuleID(ctx context.Context, moduleID int64) ([]*Component, error)
	UpdateStatus(ctx context.Context, componentID int64, status ComponentStatus) error
	SetStoredFilename(ctx context.Context, componentID int64, filename string) error
	UpdateEmbedStatus(ctx context.Context, componentID int64, status EmbedStatus) error
	FindPendingEmbeds(ctx context.Context) ([]*PendingEmbed, error)
}

type CompletionRepository interface {
	Upsert(ctx context.Context, completion *ComponentCompletion) error
	FindCompletedIDsByModule(ctx context.Context, userID int64, moduleID int64) ([]int64, error)
}

type RatingRepository interface {
	Upsert(ctx context.Context, rating *CourseRating) error
	ComputeAverage(ctx context.Context, courseID int64) (float64, error)
}

type EnrollmentRepository interface {
	Insert(ctx context.Context, enrollment *Enrollment) error
	FindEnrollment(ctx context.Context, userID int64, courseID int64) (*Enrollment, error)
	IsEnrolled(ctx context.Context, userID int64, courseID int64) (bool, error)
	IsEnrolledByComponent(ctx context.Context, userID int64, componentID int64) (bool, error)
	FindEnrolledCoursesWithProgress(ctx context.Context, userID int64, status string) ([]*CourseProgressResponse, error)
	GetUserCourseStats(ctx context.Context, userID int64) (enrolledCount int64, completedCount int64, err error)
}

type QuizRepository interface {
	ReplaceQuestions(ctx context.Context, componentID int64, questions []*QuizQuestion) error
	FindByComponentID(ctx context.Context, componentID int64) ([]*QuizQuestion, error)
}
