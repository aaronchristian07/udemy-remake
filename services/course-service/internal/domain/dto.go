package domain

import "time"

type CreateCourseRequest struct {
	Title        string       `json:"title" binding:"required,max=200"`
	Description  string       `json:"description" binding:"required"`
	Price        int64        `json:"price" binding:"required,min=0"`
	CategoryID   int64        `json:"category_id" binding:"required"`
	Level        CourseLevel  `json:"level" binding:"required,oneof=beginner intermediate advanced"`
	ThumbnailURL string       `json:"thumbnail_url"`
	Status       CourseStatus `json:"status" binding:"required,oneof=draft published"`
}

type UpdateCourseRequest struct {
	Title        *string       `json:"title" binding:"omitempty,max=200"`
	Description  *string       `json:"description"`
	Price        *int64        `json:"price" binding:"omitempty,min=0"`
	CategoryID   *int64        `json:"category_id"`
	Level        *CourseLevel  `json:"level" binding:"omitempty,oneof=beginner intermediate advanced"`
	ThumbnailURL *string       `json:"thumbnail_url"`
	Status       *CourseStatus `json:"status" binding:"omitempty,oneof=draft published"`
}

type CourseResponse struct {
	ID                     int64            `json:"id"`
	LecturerID             int64            `json:"lecturer_id"`
	LecturerUsername       string           `json:"lecturer_username"`
	LecturerProfilePicture string           `json:"lecturer_profile_picture"`
	Title                  string           `json:"title"`
	Description            string           `json:"description"`
	Price                  int64            `json:"price"`
	Category               CategoryResponse `json:"category"`
	Level                  CourseLevel      `json:"level"`
	ThumbnailURL           string           `json:"thumbnail_url"`
	Status                 CourseStatus     `json:"status"`
	Rating                 float64          `json:"rating"`
	EnrollmentCount        int              `json:"enrollment_count"`
	ModuleCount            int              `json:"module_count"`
	Modules                []ModuleResponse `json:"modules,omitempty"`
	CreatedAt              time.Time        `json:"created_at"`
	UpdatedAt              time.Time        `json:"updated_at"`
}

type CourseProgressResponse struct {
	CourseResponse
	CompletedComponents int       `json:"completed_components"`
	TotalComponents     int       `json:"total_components"`
	ProgressPercent     float64   `json:"progress_percent"`
	EnrolledAt          time.Time `json:"enrolled_at"`
	DerivedStatus       string    `json:"derived_status"`
}

type RateCourseRequest struct {
	Stars int `json:"stars" binding:"required,min=1,max=5"`
}

type CreateCategoryRequest struct {
	Name string `json:"name" binding:"required,max=100"`
}

type CategoryResponse struct {
	ID   int64  `json:"id"`
	Name string `json:"name"`
}

type CreateModuleRequest struct {
	Title       string `json:"title" binding:"required,max=200"`
	Description string `json:"description" binding:"required"`
}

type UpdateModuleRequest struct {
	Title       *string `json:"title" binding:"omitempty,max=200"`
	Description *string `json:"description"`
}

type ReorderModulesRequest struct {
	ModuleIDs []int64 `json:"module_ids" binding:"required,min=1"`
}

type ModuleResponse struct {
	ID          int64               `json:"id"`
	CourseID    int64               `json:"course_id"`
	Title       string              `json:"title"`
	Description string              `json:"description"`
	SortOrder   int                 `json:"sort_order"`
	Components  []ComponentResponse `json:"components,omitempty"`
	IsCompleted *bool               `json:"is_completed,omitempty"`
	CreatedAt   time.Time           `json:"created_at"`
}

type CreateComponentRequest struct {
	Type  ComponentType `json:"type" binding:"required,oneof=video document quiz"`
	Title string        `json:"title" binding:"required,max=200"`
}

type UpdateComponentRequest struct {
	Title *string `json:"title" binding:"omitempty,max=200"`
}

type ComponentResponse struct {
	ID          int64           `json:"id"`
	ModuleID    int64           `json:"module_id"`
	Type        ComponentType   `json:"type"`
	Title       string          `json:"title"`
	Status      ComponentStatus `json:"status"`
	SortOrder   int             `json:"sort_order"`
	IsCompleted *bool           `json:"is_completed,omitempty"`
	CreatedAt   time.Time       `json:"created_at"`
}

type GrantEnrollmentRequest struct {
	UserID        int64
	CourseID      int64
	TransactionID string
}

type QuizQuestionInput struct {
	Question      string `json:"question"       binding:"required"`
	OptionA       string `json:"option_a"       binding:"required"`
	OptionB       string `json:"option_b"       binding:"required"`
	OptionC       string `json:"option_c"       binding:"required"`
	OptionD       string `json:"option_d"       binding:"required"`
	CorrectOption string `json:"correct_option" binding:"required,oneof=A B C D"`
	Reason        string `json:"reason"         binding:"required"`
}

type UpsertQuizRequest struct {
	Questions []QuizQuestionInput `json:"questions" binding:"required,min=1"`
}

type QuizQuestionResponse struct {
	ID       int64  `json:"id"`
	Question string `json:"question"`
	OptionA  string `json:"option_a"`
	OptionB  string `json:"option_b"`
	OptionC  string `json:"option_c"`
	OptionD  string `json:"option_d"`
}

type QuizSubmitRequest struct {
	Answers []QuizAnswer `json:"answers" binding:"required,min=1"`
}

type QuizAnswer struct {
	QuestionID     int64  `json:"question_id"     binding:"required"`
	SelectedOption string `json:"selected_option" binding:"required,oneof=A B C D"`
}

type QuizSubmitResponse struct {
	Results []QuizQuestionResult `json:"results"`
	Passed  bool                 `json:"passed"`
}

type QuizQuestionResult struct {
	QuestionID    int64  `json:"question_id"`
	Correct       bool   `json:"correct"`
	CorrectOption string `json:"correct_option"`
	Reason        string `json:"reason"`
}

type TranscodeInput struct {
	UploadID    string `json:"upload_id"`
	ComponentID int64  `json:"component_id"`
}
