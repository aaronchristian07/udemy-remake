package domain

import (
	"context"
	"fmt"
	"io"
	"time"
)

type StorageRepository interface {
	Upload(ctx context.Context, key string, body io.Reader, size int64, contentType string) error
	Presign(ctx context.Context, key string, ttl time.Duration) (string, error)
	Download(ctx context.Context, key string) (io.ReadCloser, int64, string, error)
	Delete(ctx context.Context, key string) error
}

func ThumbnailKey(livestreamID int64, filename string) string {
	return fmt.Sprintf("livestreams/%d/thumbnail/%s", livestreamID, filename)
}
