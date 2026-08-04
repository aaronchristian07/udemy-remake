package domain

import "context"

type AIClient interface {
	EmbedDocument(ctx context.Context, courseID, documentID int64, documentURL string) error
}
