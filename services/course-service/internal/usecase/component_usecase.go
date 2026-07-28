package usecase

import (
	"context"
	"errors"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
)

type componentUsecase struct {
	componentRepo  domain.ComponentRepository
	completionRepo domain.CompletionRepository
	ratingRepo     domain.RatingRepository
	moduleRepo     domain.ModuleRepository
	courseRepo     domain.CourseRepository
}

func NewComponentUsecase(
	componentRepo domain.ComponentRepository,
	completionRepo domain.CompletionRepository,
	ratingRepo domain.RatingRepository,
	moduleRepo domain.ModuleRepository,
	courseRepo domain.CourseRepository,
) domain.ComponentUsecase {
	return &componentUsecase{
		componentRepo:  componentRepo,
		completionRepo: completionRepo,
		ratingRepo:     ratingRepo,
		moduleRepo:     moduleRepo,
		courseRepo:     courseRepo,
	}
}

func (u *componentUsecase) assertCourseOwnership(ctx context.Context, courseID int64, lecturerID int64) error {
	course, err := u.courseRepo.FindByIDCatalog(ctx, courseID)
	if err != nil {
		return err
	}
	if course.LecturerID != lecturerID {
		return errors.New("forbidden")
	}
	return nil
}

func (u *componentUsecase) CreateShell(ctx context.Context, component *domain.Component, courseID int64, lecturerID int64) error {
	if err := u.assertCourseOwnership(ctx, courseID, lecturerID); err != nil {
		return err
	}
	component.Status = domain.ComponentStatusEmpty
	return u.componentRepo.Insert(ctx, component)
}

func (u *componentUsecase) MarkComplete(ctx context.Context, componentID int64, userID int64) error {
	if err := u.completionRepo.Upsert(ctx, &domain.ComponentCompletion{
		UserID:      userID,
		ComponentID: componentID,
	}); err != nil {
		return err
	}
	return nil
}

func (u *componentUsecase) UpsertRating(ctx context.Context, courseID int64, userID int64, stars int) error {
	if err := u.ratingRepo.Upsert(ctx, &domain.CourseRating{
		CourseID: courseID,
		UserID:   userID,
		Stars:    stars,
	}); err != nil {
		return err
	}
	avg, err := u.ratingRepo.ComputeAverage(ctx, courseID)
	if err != nil {
		return err
	}
	return u.courseRepo.UpdateRating(ctx, courseID, avg)
}

func (u *componentUsecase) UpdateStatus(ctx context.Context, componentID int64, status domain.ComponentStatus) error {
	return u.componentRepo.UpdateStatus(ctx, componentID, status)
}
