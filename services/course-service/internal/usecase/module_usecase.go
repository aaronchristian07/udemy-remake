package usecase

import (
	"context"
	"errors"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
)

type moduleUsecase struct {
	moduleRepo domain.ModuleRepository
	courseRepo domain.CourseRepository
}

func NewModuleUsecase(
	moduleRepo domain.ModuleRepository,
	courseRepo domain.CourseRepository,
) domain.ModuleUsecase {
	return &moduleUsecase{
		moduleRepo: moduleRepo,
		courseRepo: courseRepo,
	}
}

func (u *moduleUsecase) AssertOwnership(ctx context.Context, courseID int64, lecturerID int64) error {
	course, err := u.courseRepo.FindByIDCatalog(ctx, courseID)
	if err != nil {
		return err
	}
	if course.LecturerID != lecturerID {
		return errors.New("forbidden")
	}
	return nil
}

func (u *moduleUsecase) CreateModule(ctx context.Context, module *domain.Module, lecturerID int64) error {
	if err := u.AssertOwnership(ctx, module.CourseID, lecturerID); err != nil {
		return err
	}
	return u.moduleRepo.Insert(ctx, module)
}

func (u *moduleUsecase) UpdateModule(ctx context.Context, module *domain.Module, lecturerID int64) error {
	if err := u.AssertOwnership(ctx, module.CourseID, lecturerID); err != nil {
		return err
	}
	return u.moduleRepo.Update(ctx, module)
}

func (u *moduleUsecase) GetModuleByID(ctx context.Context, moduleID int64) (*domain.Module, error) {
	return u.moduleRepo.FindByID(ctx, moduleID)
}

func (u *moduleUsecase) ReorderModules(ctx context.Context, courseID int64, moduleIDs []int64, lecturerID int64) error {
	if err := u.AssertOwnership(ctx, courseID, lecturerID); err != nil {
		return err
	}
	return u.moduleRepo.Reorder(ctx, courseID, moduleIDs)
}
