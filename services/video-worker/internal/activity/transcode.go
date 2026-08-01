package activity

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"

	"go.temporal.io/sdk/activity"

	"github.com/Acad600-TPA/WEB-AO-261/services/video-worker/internal/domain"
	"github.com/Acad600-TPA/WEB-AO-261/services/video-worker/internal/storage"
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
	localRaw := filepath.Join(os.TempDir(), fmt.Sprintf("%s-%s-raw.mp4", input.UploadID, input.Quality.Name))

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

	// Read and rewrite playlist with API paths before uploading
	playlistBytes, err := os.ReadFile(playlistPath)
	if err != nil {
		return fmt.Errorf("read playlist: %w", err)
	}
	rewritten := rewritePlaylistSegments(string(playlistBytes), input.ComponentID, input.Quality.Name)
	playlistKey := fmt.Sprintf("courses/components/%d/video/%s/playlist.m3u8", input.ComponentID, input.Quality.Name)
	if err := s.Upload(ctx, playlistKey, strings.NewReader(rewritten), int64(len(rewritten)), "application/vnd.apple.mpegurl"); err != nil {
		return fmt.Errorf("upload playlist: %w", err)
	}

	// Upload segments only
	entries, err := os.ReadDir(outDir)
	if err != nil {
		return fmt.Errorf("read output dir: %w", err)
	}

	for _, entry := range entries {
		if entry.IsDir() || filepath.Ext(entry.Name()) != ".ts" {
			continue
		}

		localPath := filepath.Join(outDir, entry.Name())
		remoteKey := fmt.Sprintf("courses/components/%d/video/%s/%s",
			input.ComponentID, input.Quality.Name, entry.Name())

		f, err := os.Open(localPath)
		if err != nil {
			return fmt.Errorf("open segment %s: %w", entry.Name(), err)
		}
		fi, _ := f.Stat()
		if err := s.Upload(ctx, remoteKey, f, fi.Size(), "video/MP2T"); err != nil {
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

func rewritePlaylistSegments(content string, componentID int64, quality string) string {
	lines := strings.Split(content, "\n")
	for i, line := range lines {
		trimmed := strings.TrimSpace(line)
		if strings.HasSuffix(trimmed, ".ts") {
			lines[i] = fmt.Sprintf("/api/courses/video/%d/%s/%s", componentID, quality, trimmed)
		}
	}
	return strings.Join(lines, "\n")
}

func GenerateMasterPlaylistActivity(ctx context.Context, input domain.MarkReadyInput) error {
	log := activity.GetLogger(ctx)
	log.Info("GenerateMasterPlaylistActivity started", "component_id", input.ComponentID)

	s := storage.FromContext(ctx)

	master := `#EXTM3U
#EXT-X-VERSION:3
#EXT-X-STREAM-INF:BANDWIDTH=400000,RESOLUTION=426x240
low/playlist.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=1200000,RESOLUTION=1280x720
mid/playlist.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=3000000,RESOLUTION=1920x1080
high/playlist.m3u8`

	key := fmt.Sprintf("courses/components/%d/video/master.m3u8", input.ComponentID)
	content := strings.NewReader(master)

	if err := s.Upload(ctx, key, content, int64(len(master)), "application/vnd.apple.mpegurl"); err != nil {
		return fmt.Errorf("upload master playlist: %w", err)
	}

	log.Info("GenerateMasterPlaylistActivity completed", "component_id", input.ComponentID)
	return nil
}
