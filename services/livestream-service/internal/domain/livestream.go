package domain

import (
	"context"
	"time"
)

type Livestream struct {
	ID                     int64  `gorm:"primaryKey;autoIncrement"`
	LecturerID             int64  `gorm:"not null;index"`
	LecturerUsername       string `gorm:"not null"`
	LecturerProfilePicture string
	Title                  string `gorm:"not null"`
	Description            string
	ThumbnailURL           string
	Status                 string `gorm:"not null;default:'live'"` // "live" | "ended"
	LiveKitRoomName        string `gorm:"uniqueIndex"`
	CreatedAt              time.Time
	EndedAt                *time.Time
	SearchVector           string `gorm:"column:search_vector;<-:false;-:migration"`
}

func (Livestream) TableName() string { return "livestreams" }

type LivestreamUsecase interface {
	StartLivestream(ctx context.Context, lecturerID int64, in StartLivestreamRequest) (*StartLivestreamResponse, error)
	Browse(ctx context.Context, query string) ([]LivestreamListItem, error)
	GetByID(ctx context.Context, id int64) (*LivestreamDetail, error)
	IssueViewerToken(ctx context.Context, id int64, userID int64, username string) (*TokenResponse, error)
	EndLivestream(ctx context.Context, id int64, requesterID int64) error
	EnsureEnded(ctx context.Context, id int64) error
}

type LivestreamRepository interface {
	Insert(ctx context.Context, ls *Livestream) error
	FindByID(ctx context.Context, id int64) (*Livestream, error)
	FindByIDs(ctx context.Context, ids []int64) ([]Livestream, error)
	UpdateRoomName(ctx context.Context, id int64, roomName string) error
	UpdateStatusEnded(ctx context.Context, id int64, endedAt time.Time) error
	SearchBM25(ctx context.Context, query string, limit int) ([]Livestream, error)
}
