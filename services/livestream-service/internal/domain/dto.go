package domain

import "time"

type StartLivestreamRequest struct {
	Title        string `json:"title" binding:"required,min=3,max=200"`
	Description  string `json:"description"`
	ThumbnailURL string `json:"thumbnail_url"`
}

type StartLivestreamResponse struct {
	ID                     int64     `json:"id"`
	Title                  string    `json:"title"`
	Description            string    `json:"description"`
	ThumbnailURL           string    `json:"thumbnail_url"`
	Status                 string    `json:"status"`
	LecturerUsername       string    `json:"lecturer_username"`
	LecturerProfilePicture string    `json:"lecturer_profile_picture"`
	LiveKitURL             string    `json:"livekit_url"`
	LiveKitToken           string    `json:"livekit_token"`
	CreatedAt              time.Time `json:"created_at"`
}

type LivestreamListItem struct {
	ID                     int64  `json:"id"`
	Title                  string `json:"title"`
	ThumbnailURL           string `json:"thumbnail_url"`
	LecturerUsername       string `json:"lecturer_username"`
	LecturerProfilePicture string `json:"lecturer_profile_picture"`
	Status                 string `json:"status"`
	ViewerCount            int64  `json:"viewer_count"`
}

type LivestreamDetail struct {
	ID                     int64      `json:"id"`
	Title                  string     `json:"title"`
	Description            string     `json:"description"`
	ThumbnailURL           string     `json:"thumbnail_url"`
	LecturerID             int64      `json:"lecturer_id"`
	LecturerUsername       string     `json:"lecturer_username"`
	LecturerProfilePicture string     `json:"lecturer_profile_picture"`
	Status                 string     `json:"status"`
	ViewerCount            int64      `json:"viewer_count"`
	CreatedAt              time.Time  `json:"created_at"`
	EndedAt                *time.Time `json:"ended_at,omitempty"`
}

type TokenResponse struct {
	LiveKitURL   string `json:"livekit_url"`
	LiveKitToken string `json:"livekit_token"`
}
