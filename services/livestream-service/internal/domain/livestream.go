package domain

import (
	"context"
	"io"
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
	StartLivestream(ctx context.Context,
		lecturerID int64,
		in StartLivestreamRequest,
		body io.Reader,
		size int64,
		filename, contentType string,
	) (*StartLivestreamResponse, error)
	ResumeLivestream(ctx context.Context, lecturerID int64) (*StartLivestreamResponse, error)
	Browse(ctx context.Context, query string) ([]LivestreamListItem, error)
	GetByID(ctx context.Context, id int64) (*LivestreamDetail, error)
	IssueViewerToken(ctx context.Context, id int64, userID int64) (*TokenResponse, error)
	EndLivestream(ctx context.Context, id int64, requesterID int64) error
	EnsureEnded(ctx context.Context, id int64) error
}

type LivestreamRepository interface {
	Insert(ctx context.Context, ls *Livestream) error
	FindByID(ctx context.Context, id int64) (*Livestream, error)
	FindActiveByLecturerID(ctx context.Context, lecturerID int64) (*Livestream, error)
	EndAllLiveByLecturerID(ctx context.Context, lecturerID int64, endedAt time.Time) error
	FindByIDs(ctx context.Context, ids []int64) ([]Livestream, error)
	UpdateRoomName(ctx context.Context, id int64, roomName string) error
	UpdateThumbnailURL(ctx context.Context, id int64, thumbnailURL string) error
	UpdateStatusEnded(ctx context.Context, id int64, endedAt time.Time) error
	SearchBM25(ctx context.Context, query string, limit int) ([]Livestream, error)
}
