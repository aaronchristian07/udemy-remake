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

func DocumentKey(courseID, moduleID, componentID int64, filename string) string {
	return fmt.Sprintf("courses/%d/modules/%d/components/%d/documents/%s",
		courseID, moduleID, componentID, filename)
}

func VideoSegmentKey(componentID int64, quality, segment string) string {
	return fmt.Sprintf("courses/components/%d/video/%s/%s", componentID, quality, segment)
}

func VideoPlaylistKey(componentID int64, quality string) string {
	return fmt.Sprintf("courses/components/%d/video/%s/playlist.m3u8", componentID, quality)
}

func VideoMasterKey(componentID int64) string {
	return fmt.Sprintf("courses/components/%d/video/master.m3u8", componentID)
}

func VideoRawKey(uploadID string) string {
	return fmt.Sprintf("tmp/%s/raw.mp4", uploadID)
}
