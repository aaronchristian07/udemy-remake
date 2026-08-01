package activity

import (
	"context"
	"fmt"
	"strings"

	"go.temporal.io/sdk/activity"
	"google.golang.org/grpc"

	"github.com/Acad600-TPA/WEB-AO-261/services/video-worker/internal/domain"
	coursepb "github.com/Acad600-TPA/WEB-AO-261/services/video-worker/internal/pb/course"
	"github.com/Acad600-TPA/WEB-AO-261/services/video-worker/internal/storage"
)

func buildMasterPlaylist(componentID int64) string {
	var sb strings.Builder
	sb.WriteString("#EXTM3U\n#EXT-X-VERSION:3\n")
	for _, q := range domain.Qualities {
		sb.WriteString(fmt.Sprintf(
			"#EXT-X-STREAM-INF:BANDWIDTH=%d,RESOLUTION=%s\n/api/courses/video/%d/%s/playlist.m3u8\n",
			q.Bandwidth, q.Resolution, componentID, q.Name,
		))
	}
	return sb.String()
}

func MarkReadyActivity(ctx context.Context, input domain.MarkReadyInput) error {
	log := activity.GetLogger(ctx)

	s := storage.FromContext(ctx)

	masterKey := fmt.Sprintf("courses/components/%d/video/master.m3u8", input.ComponentID)
	masterBody := buildMasterPlaylist(input.ComponentID)

	if err := s.Upload(ctx, masterKey,
		strings.NewReader(masterBody),
		int64(len(masterBody)),
		"application/vnd.apple.mpegurl",
	); err != nil {
		return fmt.Errorf("upload master playlist: %w", err)
	}

	conn := grpcConnFromContext(ctx)
	client := coursepb.NewCourseServiceClient(conn)

	_, err := client.UpdateComponentStatus(ctx, &coursepb.UpdateComponentStatusRequest{
		ComponentId: input.ComponentID,
		Status:      "ready",
	})
	if err != nil {
		return fmt.Errorf("update component status: %w", err)
	}

	rawKey := fmt.Sprintf("tmp/%s/raw.mp4", input.UploadID)
	if err := s.Delete(ctx, rawKey); err != nil {
		log.Warn("failed to delete raw MP4", "key", rawKey, "error", err)
	}

	log.Info("MarkReadyActivity completed", "component_id", input.ComponentID)
	return nil
}

func grpcConnFromContext(ctx context.Context) *grpc.ClientConn {
	conn, _ := ctx.Value(courseServiceConnKey{}).(*grpc.ClientConn)
	return conn
}

type courseServiceConnKey struct{}

func WithCourseServiceConn(ctx context.Context, conn *grpc.ClientConn) context.Context {
	return context.WithValue(ctx, courseServiceConnKey{}, conn)
}
