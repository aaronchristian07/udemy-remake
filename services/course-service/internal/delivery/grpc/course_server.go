package grpc

import (
	"context"

	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
	coursepb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/course"
)

type CourseServer struct {
	coursepb.UnimplementedCourseServiceServer
	enrollUsecase    domain.EnrollmentUsecase
	courseUsecase    domain.CourseUsecase
	componentUsecase domain.ComponentUsecase
}

func NewCourseServer(
	enrollUsecase domain.EnrollmentUsecase,
	courseUsecase domain.CourseUsecase,
	componentUsecase domain.ComponentUsecase,
) *CourseServer {
	return &CourseServer{
		enrollUsecase:    enrollUsecase,
		courseUsecase:    courseUsecase,
		componentUsecase: componentUsecase,
	}
}

func (s *CourseServer) CheckEnrollment(ctx context.Context, req *coursepb.CheckEnrollmentRequest) (*coursepb.CheckEnrollmentResponse, error) {
	if req.UserId == 0 || req.CourseId == 0 {
		return nil, status.Error(codes.InvalidArgument, "user_id and course_id are required")
	}

	enrolled, err := s.enrollUsecase.CheckEnrollment(ctx, req.UserId, req.CourseId)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "check enrollment: %v", err)
	}

	return &coursepb.CheckEnrollmentResponse{Enrolled: enrolled}, nil
}

func (s *CourseServer) GrantEnrollment(ctx context.Context, req *coursepb.GrantEnrollmentRequest) (*coursepb.GrantEnrollmentResponse, error) {
	if req.UserId == 0 || req.CourseId == 0 {
		return nil, status.Error(codes.InvalidArgument, "user_id and course_id are required")
	}
	if req.TransactionId == "" {
		return nil, status.Error(codes.InvalidArgument, "transaction_id is required")
	}

	enrollmentID, err := s.enrollUsecase.GrantEnrollment(ctx, req.UserId, req.CourseId, req.TransactionId)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "grant enrollment: %v", err)
	}

	return &coursepb.GrantEnrollmentResponse{EnrollmentId: enrollmentID}, nil
}

func (s *CourseServer) GetCourseSummary(ctx context.Context, req *coursepb.GetCourseSummaryRequest) (*coursepb.GetCourseSummaryResponse, error) {
	if req.CourseId == 0 {
		return nil, status.Error(codes.InvalidArgument, "course_id is required")
	}

	course, err := s.courseUsecase.GetCourseSummary(ctx, req.CourseId)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "get course summary: %v", err)
	}
	if course == nil {
		return nil, status.Errorf(codes.NotFound, "course %d not found", req.CourseId)
	}
	if course.Status != domain.CourseStatusPublished {
		return nil, status.Errorf(codes.FailedPrecondition, "course %d is not published", req.CourseId)
	}

	moduleTitles := make([]string, 0, len(course.Modules))
	for _, m := range course.Modules {
		moduleTitles = append(moduleTitles, m.Title)
	}

	return &coursepb.GetCourseSummaryResponse{
		CourseId:               course.ID,
		Title:                  course.Title,
		Price:                  course.Price,
		ThumbnailUrl:           course.ThumbnailURL,
		LecturerId:             course.LecturerID,
		LecturerUsername:       course.LecturerUsername,
		LecturerProfilePicture: course.LecturerProfilePicture,
		Description:            course.Description,
		Category:               course.Category.Name,
		Level:                  string(course.Level),
		ModuleTitles:           moduleTitles,
	}, nil
}

func (s *CourseServer) ListPublishedCourses(ctx context.Context, req *coursepb.ListPublishedCoursesRequest) (*coursepb.ListPublishedCoursesResponse, error) {
	courses, err := s.courseUsecase.ListPublished(ctx, int(req.Limit))
	if err != nil {
		return nil, status.Errorf(codes.Internal, "list published courses: %v", err)
	}

	entries := make([]*coursepb.CourseCatalogEntry, 0, len(courses))
	for _, c := range courses {
		entries = append(entries, &coursepb.CourseCatalogEntry{
			CourseId:         c.ID,
			Title:            c.Title,
			ShortDescription: truncate(c.Description, 240),
			Category:         c.Category.Name,
			Level:            string(c.Level),
			Price:            c.Price,
			ThumbnailUrl:     c.ThumbnailURL,
			LecturerUsername: c.LecturerUsername,
			Rating:           c.Rating,
		})
	}

	return &coursepb.ListPublishedCoursesResponse{Courses: entries}, nil
}

func truncate(s string, max int) string {
	if len(s) <= max {
		return s
	}
	return s[:max] + "..."
}

func (s *CourseServer) GetUserCourseStats(ctx context.Context, req *coursepb.GetUserCourseStatsRequest) (*coursepb.GetUserCourseStatsResponse, error) {
	if req.UserId == 0 {
		return nil, status.Error(codes.InvalidArgument, "user_id is required")
	}

	enrolled, completed, err := s.enrollUsecase.GetUserCourseStats(ctx, req.UserId)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "get user course stats: %v", err)
	}

	return &coursepb.GetUserCourseStatsResponse{
		EnrolledCount:  enrolled,
		CompletedCount: completed,
	}, nil
}

func (s *CourseServer) UpdateComponentStatus(ctx context.Context, req *coursepb.UpdateComponentStatusRequest) (*coursepb.UpdateComponentStatusResponse, error) {
	if req.ComponentId == 0 {
		return nil, status.Error(codes.InvalidArgument, "component_id is required")
	}

	var cs domain.ComponentStatus
	switch req.Status {
	case "ready":
		cs = domain.ComponentStatusReady
	case "failed":
		cs = domain.ComponentStatusFailed
	default:
		return nil, status.Errorf(codes.InvalidArgument, "invalid status %q", req.Status)
	}

	if err := s.componentUsecase.UpdateStatus(ctx, req.ComponentId, cs); err != nil {
		return nil, status.Errorf(codes.Internal, "update component status: %v", err)
	}

	return &coursepb.UpdateComponentStatusResponse{}, nil
}
