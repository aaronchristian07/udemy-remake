package activity

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"

	"go.temporal.io/sdk/activity"

	"github.com/Acad600-TPA/WEB-AO-261/services/video-worker-service/internal/domain"
	"github.com/Acad600-TPA/WEB-AO-261/services/video-worker-service/internal/storage"
)

func TranscodeActivity(ctx context.Context, input domain.ActivityInput) error {
	log := activity.GetLogger(ctx)
	log.Info("TranscodeActivity started",
		"upload_id", input.UploadID,
		"component_id", input.ComponentID,
		"quality", input.Quality.Name,
	)

	s := storage.FromContext(ctx)

	rawKey := fmt.Sprintf("tmp/%s/raw.mp4", input.UploadID)
	localRaw := filepath.Join(os.TempDir(), input.UploadID+"-raw.mp4")

	if err := s.Download(ctx, rawKey, localRaw); err != nil {
		return fmt.Errorf("download raw mp4: %w", err)
	}
	defer os.Remove(localRaw)

	outDir := filepath.Join(os.TempDir(), fmt.Sprintf("%s-%s", input.UploadID, input.Quality.Name))
	if err := os.MkdirAll(outDir, 0755); err != nil {
		return fmt.Errorf("create output dir: %w", err)
	}
	defer os.RemoveAll(outDir)

	playlistPath := filepath.Join(outDir, "playlist.m3u8")
	segmentPattern := filepath.Join(outDir, "segment_%03d.ts")

	activity.RecordHeartbeat(ctx, "starting ffmpeg")

	cmd := exec.CommandContext(ctx, "ffmpeg",
		"-i", localRaw,
		"-vf", fmt.Sprintf("scale=%s", input.Quality.Scale),
		"-c:v", "libx264",
		"-crf", "23", // quality factor
		"-preset", "fast", // encoding speed vs compression trade-off
		"-c:a", "aac",
		"-b:a", "128k",
		"-hls_time", "6", // 6-second segments
		"-hls_playlist_type", "vod",
		"-hls_segment_filename", segmentPattern,
		playlistPath,
	)
	cmd.Stdout = os.Stdout
	cmd.Stderr = os.Stderr

	if err := cmd.Run(); err != nil {
		return fmt.Errorf("ffmpeg failed for quality %s: %w", input.Quality.Name, err)
	}

	activity.RecordHeartbeat(ctx, "uploading segments")

	entries, err := os.ReadDir(outDir)
	if err != nil {
		return fmt.Errorf("read output dir: %w", err)
	}

	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}

		localPath := filepath.Join(outDir, entry.Name())
		var (
			remoteKey   string
			contentType string
		)

		switch filepath.Ext(entry.Name()) {
		case ".m3u8":
			remoteKey = fmt.Sprintf("courses/components/%d/video/%s/playlist.m3u8",
				input.ComponentID, input.Quality.Name)
			contentType = "application/vnd.apple.mpegurl"
		case ".ts":
			remoteKey = fmt.Sprintf("courses/components/%d/video/%s/%s",
				input.ComponentID, input.Quality.Name, entry.Name())
			contentType = "video/MP2T"
		default:
			continue
		}

		f, err := os.Open(localPath)
		if err != nil {
			return fmt.Errorf("open segment %s: %w", entry.Name(), err)
		}

		fi, _ := f.Stat()
		if err := s.Upload(ctx, remoteKey, f, fi.Size(), contentType); err != nil {
			f.Close()
			return fmt.Errorf("upload segment %s: %w", entry.Name(), err)
		}
		f.Close()
	}

	log.Info("TranscodeActivity completed",
		"component_id", input.ComponentID,
		"quality", input.Quality.Name,
	)
	return nil
}
