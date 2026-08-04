package domain

import "context"

type ViewerCount struct {
	StreamID int64
	Count    int64
}

type ViewerCountRepository interface {
	Register(ctx context.Context, streamID int64) error
	Join(ctx context.Context, streamID int64) error
	Leave(ctx context.Context, streamID int64) error
	Top10(ctx context.Context) ([]ViewerCount, error)
	Count(ctx context.Context, streamID int64) (int64, error)
	CountMany(ctx context.Context, streamIDs []int64) (map[int64]int64, error)
	Remove(ctx context.Context, streamID int64) error
}
