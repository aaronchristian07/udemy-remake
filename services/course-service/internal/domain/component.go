package domain

type ComponentType string

const (
	ComponentTypeVideo    ComponentType = "video"
	ComponentTypeDocument ComponentType = "document"
	ComponentTypeQuiz     ComponentType = "quiz"
)

type ComponentStatus string

const (
	ComponentStatusEmpty      ComponentStatus = "empty"
	ComponentStatusProcessing ComponentStatus = "processing"
	ComponentStatusReady      ComponentStatus = "ready"
	ComponentStatusFailed     ComponentStatus = "failed"
)

type EmbedStatus string

const (
	EmbedStatusPending  EmbedStatus = "pending"
	EmbedStatusEmbedded EmbedStatus = "embedded"
	EmbedStatusFailed   EmbedStatus = "failed"
)

type Component struct {
	Base
	ModuleID       int64           `gorm:"not null;index"`
	Type           ComponentType   `gorm:"type:varchar(20);not null"`
	Title          string          `gorm:"type:varchar(200);not null"`
	Status         ComponentStatus `gorm:"type:varchar(20);not null;default:'empty'"`
	SortOrder      int             `gorm:"column:sort_order;not null;default:0"`
	StoredFilename string          `gorm:"type:varchar(500);default:''"`
	EmbedStatus    EmbedStatus     `gorm:"type:varchar(20);not null;default:'pending'"`
}

type PendingEmbed struct {
	ComponentID    int64
	ModuleID       int64
	CourseID       int64
	StoredFilename string
}
