package usecase

import (
	"context"
	"fmt"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
)

type enrollmentUsecase struct {
	enrollRepo domain.EnrollmentRepository
	courseRepo domain.CourseRepository
}

func NewEnrollmentUsecase(
	enrollRepo domain.EnrollmentRepository,
	courseRepo domain.CourseRepository,
) domain.EnrollmentUsecase {
	return &enrollmentUsecase{
		enrollRepo: enrollRepo,
		courseRepo: courseRepo,
	}
}

func (u *enrollmentUsecase) CheckEnrollment(ctx context.Context, userID int64, courseID int64) (bool, error) {
	return u.enrollRepo.IsEnrolled(ctx, userID, courseID)
}

func (u *enrollmentUsecase) GetEnrolledCourses(ctx context.Context, userID int64, status string) ([]*domain.CourseProgressResponse, error) {
	return u.enrollRepo.FindEnrolledCoursesWithProgress(ctx, userID, status)
}

func (u *enrollmentUsecase) GrantEnrollment(ctx context.Context, userID int64, courseID int64, transactionID string) (int64, error) {
	existing, err := u.enrollRepo.FindEnrollment(ctx, userID, courseID)
	if err == nil && existing != nil {
		return existing.ID, nil
	}

	enrollment := &domain.Enrollment{
		UserID:        userID,
		CourseID:      courseID,
		TransactionID: transactionID,
	}
	if err := u.enrollRepo.Insert(ctx, enrollment); err != nil {
		return 0, err
	}

	err = u.courseRepo.IncrementEnrollmentCount(ctx, courseID)
	if err != nil {
		fmt.Println("===== FAIL TO INCREMENT COURSE ENROLLMENT COUNT =====")
	}

	return enrollment.ID, nil
}

func (u *enrollmentUsecase) GetUserCourseStats(ctx context.Context, userID int64) (enrolledCount int64, completedCount int64, err error) {
	return u.enrollRepo.GetUserCourseStats(ctx, userID)
}
