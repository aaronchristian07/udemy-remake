package grpc

import (
	"context"
	"fmt"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"
	coursepb "github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/pb/course"
)

type courseGRPCClient struct {
	client coursepb.CourseServiceClient
}

func NewCourseGRPCClient(client coursepb.CourseServiceClient) domain.CourseClient {
	return &courseGRPCClient{client: client}
}

func (c *courseGRPCClient) GetUserCourseStats(ctx context.Context, userID int64) (domain.CourseStats, error) {
	resp, err := c.client.GetUserCourseStats(ctx, &coursepb.GetUserCourseStatsRequest{UserId: userID})
	if err != nil {
		return domain.CourseStats{}, fmt.Errorf("GrantEnrollment(user=%d): %w", userID, err)
	}
	return domain.CourseStats{
		EnrolledCount:  resp.EnrolledCount,
		CompletedCount: resp.CompletedCount,
	}, nil
}
