package activity

import (
	"context"
	"fmt"

	"go.temporal.io/sdk/activity"
	"google.golang.org/grpc"

	"github.com/Acad600-TPA/WEB-AO-261/services/video-worker-service/internal/domain"
	coursepb "github.com/Acad600-TPA/WEB-AO-261/services/video-worker-service/internal/pb/course"
	"github.com/Acad600-TPA/WEB-AO-261/services/video-worker-service/internal/storage"
)

func MarkReadyActivity(ctx context.Context, input domain.MarkReadyInput) error {
	log := activity.GetLogger(ctx)

	conn := grpcConnFromContext(ctx)
	client := coursepb.NewCourseServiceClient(conn)

	_, err := client.UpdateComponentStatus(ctx, &coursepb.UpdateComponentStatusRequest{
		ComponentId: input.ComponentID,
		Status:      "ready",
	})
	if err != nil {
		return fmt.Errorf("update component status: %w", err)
	}

	s := storage.FromContext(ctx)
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
