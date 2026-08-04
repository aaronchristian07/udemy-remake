package grpc

import (
	"context"
	"fmt"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
	aipb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/ai"
)

type aiGRPCClient struct {
	client aipb.AIServiceClient
}

func NewAIGRPCClient(client aipb.AIServiceClient) domain.AIClient {
	return &aiGRPCClient{client: client}
}

func (c *aiGRPCClient) EmbedDocument(
	ctx context.Context,
	courseID, documentID int64,
	documentURL string,
) error {
	resp, err := c.client.EmbedDocument(ctx, &aipb.EmbedDocumentRequest{
		CourseId:    courseID,
		DocumentId:  documentID,
		DocumentUrl: documentURL,
	})
	if err != nil {
		return fmt.Errorf("EmbedDocument(course=%d, document=%d): %w", courseID, documentID, err)
	}
	if !resp.Success {
		return fmt.Errorf("EmbedDocument(course=%d, document=%d): returned success=false", courseID, documentID)
	}
	return nil
}
