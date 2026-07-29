package domain

type TranscodeInput struct {
	UploadID    string `json:"upload_id"`
	ComponentID int64  `json:"component_id"`
}

type TranscodeResult struct {
	ComponentID int64 `json:"component_id"`
}

type Quality struct {
	Name       string // "low" | "mid" | "high"
	Scale      string // FFmpeg -vf scale value
	Bandwidth  int    // bits/s — written into master playlist EXT-X-STREAM-INF
	Resolution string // WxH — written into master playlist
}

var Qualities = []Quality{
	{Name: "low", Scale: "854:480", Bandwidth: 800000, Resolution: "854x480"},
	{Name: "mid", Scale: "1280:720", Bandwidth: 2500000, Resolution: "1280x720"},
	{Name: "high", Scale: "1920:1080", Bandwidth: 5000000, Resolution: "1920x1080"},
}

type ActivityInput struct {
	UploadID    string
	ComponentID int64
	Quality     Quality
}

type MarkReadyInput struct {
	ComponentID int64
	UploadID    string
}
