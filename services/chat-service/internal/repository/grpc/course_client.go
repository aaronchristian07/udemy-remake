package grpc

import (
	"context"
	"fmt"

	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/domain"
	coursepb "github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/pb/course"
)

type courseGRPCClient struct {
	client coursepb.CourseServiceClient
}

func NewCourseGRPCClient(client coursepb.CourseServiceClient) domain.CourseClient {
	return &courseGRPCClient{client: client}
}

func (c *courseGRPCClient) CheckEnrollment(ctx context.Context, userID, courseID int64) (bool, error) {
	resp, err := c.client.CheckEnrollment(ctx, &coursepb.CheckEnrollmentRequest{
		UserId:   userID,
		CourseId: courseID,
	})
	if err != nil {
		return false, fmt.Errorf("CheckEnrollment(user=%d, course=%d): %w", userID, courseID, err)
	}
	return resp.Enrolled, nil
}

func (c *courseGRPCClient) GetCourseSummary(ctx context.Context, courseID int64) (domain.CourseSummary, error) {
	resp, err := c.client.GetCourseSummary(ctx, &coursepb.GetCourseSummaryRequest{CourseId: courseID})
	if err != nil {
		return domain.CourseSummary{}, fmt.Errorf("GetCourseSummary(course=%d): %w", courseID, err)
	}
	return domain.CourseSummary{
		CourseID:               resp.CourseId,
		Title:                  resp.Title,
		Price:                  resp.Price,
		ThumbnailURL:           resp.ThumbnailUrl,
		LecturerID:             resp.LecturerId,
		LecturerUsername:       resp.LecturerUsername,
		LecturerProfilePicture: resp.LecturerProfilePicture,
	}, nil
}

func (c *courseGRPCClient) GrantEnrollment(ctx context.Context, userID, courseID int64, transactionID string) (int64, error) {
	resp, err := c.client.GrantEnrollment(ctx, &coursepb.GrantEnrollmentRequest{
		UserId:        userID,
		CourseId:      courseID,
		TransactionId: transactionID,
	})
	if err != nil {
		return 0, fmt.Errorf("GrantEnrollment(user=%d, course=%d, tx=%s): %w", userID, courseID, transactionID, err)
	}
	return resp.EnrollmentId, nil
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
