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
	Remove(ctx context.Context, streamID int64) error
}
