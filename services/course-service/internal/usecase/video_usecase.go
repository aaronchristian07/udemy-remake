package usecase

import (
	"context"
	"errors"
	"fmt"
	"io"
	"time"

	"github.com/google/uuid"
	"go.temporal.io/sdk/client"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
)

type videoUsecase struct {
	courseRepo     domain.CourseRepository
	componentRepo  domain.ComponentRepository
	enrollRepo     domain.EnrollmentRepository
	uploadStorage  domain.StorageRepository // Filer-direct — raw MP4 upload
	presignStorage domain.StorageRepository // Varnish-fronted — HLS segment reads
	temporal       client.Client
}

func NewVideoUsecase(
	courseRepo domain.CourseRepository,
	componentRepo domain.ComponentRepository,
	enrollRepo domain.EnrollmentRepository,
	uploadStorage domain.StorageRepository,
	presignStorage domain.StorageRepository,
	temporal client.Client,
) domain.VideoUsecase {
	return &videoUsecase{
		courseRepo:     courseRepo,
		componentRepo:  componentRepo,
		enrollRepo:     enrollRepo,
		uploadStorage:  uploadStorage,
		presignStorage: presignStorage,
		temporal:       temporal,
	}
}

func (u *videoUsecase) InitiateUpload(
	ctx context.Context,
	componentID int64,
	courseID int64,
	lecturerID int64,
	file io.Reader,
	size int64,
) (string, error) {
	course, err := u.courseRepo.FindByIDCatalog(ctx, courseID)
	if err != nil {
		return "", err
	}
	if course.LecturerID != lecturerID {
		return "", errors.New("forbidden")
	}

	uploadID := uuid.NewString()
	rawKey := domain.VideoRawKey(uploadID)

	if err := u.uploadStorage.Upload(ctx, rawKey, file, size, "video/mp4"); err != nil {
		return "", fmt.Errorf("upload raw mp4: %w", err)
	}

	_ = u.componentRepo.UpdateStatus(ctx, componentID, domain.ComponentStatusProcessing)

	// _, err = u.temporal.ExecuteWorkflow(ctx, client.StartWorkflowOptions{
	// 	ID:        "transcode-" + uploadID,
	// 	TaskQueue: "video-transcode-queue",
	// }, "TranscodeVideoWorkflow", domain.TranscodeInput{
	// 	UploadID:    uploadID,
	// 	ComponentID: componentID,
	// })
	// if err != nil {
	// 	return "", fmt.Errorf("start transcode workflow: %w", err)
	// }

	if u.temporal != nil {
		// Temporal worker exists — dispatch async transcoding workflow
		_, err = u.temporal.ExecuteWorkflow(ctx, client.StartWorkflowOptions{
			ID:        "transcode-" + uploadID,
			TaskQueue: "video-transcode-queue",
		}, "TranscodeVideoWorkflow", domain.TranscodeInput{
			UploadID:    uploadID,
			ComponentID: componentID,
		})
		if err != nil {
			return "", fmt.Errorf("start transcode workflow: %w", err)
		}
	} else {
		// Temporal worker not yet deployed — mark ready immediately.
		// Replace this block once the video-worker-service is running.
		_ = u.componentRepo.UpdateStatus(ctx, componentID, domain.ComponentStatusReady)
	}

	return uploadID, nil
}

func (u *videoUsecase) GetComponentStatus(ctx context.Context, componentID int64, lecturerID int64) (domain.ComponentStatus, error) {
	component, _, err := u.componentRepo.FindByIDWithModule(ctx, componentID)
	if err != nil {
		return "", err
	}
	return component.Status, nil
}

func (u *videoUsecase) GetMasterPlaylist(
	ctx context.Context,
	componentID int64,
	userID int64,
	role string,
) (string, error) {
	if err := u.checkAccess(ctx, componentID, userID, role); err != nil {
		return "", err
	}

	manifest := fmt.Sprintf(`#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=854x480
/api/video/%d/low/playlist.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2500000,RESOLUTION=1280x720
/api/video/%d/mid/playlist.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080
/api/video/%d/high/playlist.m3u8`, componentID, componentID, componentID)

	return manifest, nil
}

func (u *videoUsecase) GetSignedSegmentURL(
	ctx context.Context,
	componentID int64,
	userID int64,
	role string,
	quality string,
	segment string,
) (string, error) {
	if err := u.checkAccess(ctx, componentID, userID, role); err != nil {
		return "", err
	}

	key := domain.VideoSegmentKey(componentID, quality, segment)
	return u.presignStorage.Presign(ctx, key, 60*time.Second)
}

func (u *videoUsecase) GetSignedPlaylistURL(
	ctx context.Context,
	componentID int64,
	userID int64,
	role string,
	quality string,
) (string, error) {
	if err := u.checkAccess(ctx, componentID, userID, role); err != nil {
		return "", err
	}

	key := domain.VideoPlaylistKey(componentID, quality)
	return u.presignStorage.Presign(ctx, key, 60*time.Second)
}

func (u *videoUsecase) checkAccess(ctx context.Context, componentID int64, userID int64, role string) error {
	if role == "lecturer" {
		return nil
	}
	enrolled, err := u.enrollRepo.IsEnrolledByComponent(ctx, userID, componentID)
	if err != nil || !enrolled {
		return errors.New("forbidden")
	}
	return nil
}
