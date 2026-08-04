package usecase

import (
	"context"
	"errors"
	"fmt"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
	authpb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/auth"
)

type courseUsecase struct {
	courseRepo   domain.CourseRepository
	categoryRepo domain.CategoryRepository
	authClient   authpb.AuthServiceClient
}

func NewCourseUsecase(
	courseRepo domain.CourseRepository,
	categoryRepo domain.CategoryRepository,
	authClient authpb.AuthServiceClient,
) domain.CourseUsecase {
	return &courseUsecase{
		courseRepo:   courseRepo,
		categoryRepo: categoryRepo,
		authClient:   authClient,
	}
}

func (u *courseUsecase) Create(ctx context.Context, course *domain.Course) error {
	fmt.Printf("usecase receive lecturer id: %d\n", course.LecturerID)
	resp, err := u.authClient.FindUserByID(ctx, &authpb.GetUserRequest{
		UserId: course.LecturerID,
	})
	if err != nil {
		fmt.Printf("err: %s | %s\n", err, err.Error())
		return errors.New("failed to fetch lecturer info from auth-service")
	}
	course.LecturerUsername = resp.Username
	course.LecturerProfilePicture = resp.ProfilePicture
	return u.courseRepo.Insert(ctx, course)
}

func (u *courseUsecase) Update(ctx context.Context, course *domain.Course, lecturerID int64) error {
	existing, err := u.courseRepo.FindByIDCatalog(ctx, course.ID)
	if err != nil {
		return err
	}
	if existing.LecturerID != lecturerID {
		return errors.New("forbidden")
	}
	return u.courseRepo.Update(ctx, course)
}

func (u *courseUsecase) GetByID(ctx context.Context, courseID int64, userID int64, role string) (*domain.CourseResponse, error) {
	if role == "lecturer" {
		return u.courseRepo.FindByIDWithModules(ctx, courseID, userID)
	}
	enrolled, err := u.courseRepo.IsEnrolled(ctx, userID, courseID)
	if err != nil {
		return nil, err
	}
	if enrolled {
		return u.courseRepo.FindByIDWithModules(ctx, courseID, userID)
	}
	return u.courseRepo.FindByIDCatalog(ctx, courseID)
}

func (u *courseUsecase) GetMine(ctx context.Context, lecturerID int64, status string) ([]*domain.CourseResponse, error) {
	return u.courseRepo.FindByLecturer(ctx, lecturerID, status)
}

func (u *courseUsecase) GetByLecturerID(ctx context.Context, lecturerID int64) ([]*domain.CourseResponse, error) {
	return u.courseRepo.FindByLecturer(ctx, lecturerID, "published")
}

func (u *courseUsecase) GetTrending(ctx context.Context, category string) ([]*domain.CourseResponse, error) {
	return u.courseRepo.FindTrending(ctx, category)
}

func (u *courseUsecase) ListPublished(ctx context.Context, limit int) ([]*domain.Course, error) {
	const maxCatalogSize = 200
	if limit <= 0 || limit > maxCatalogSize {
		limit = maxCatalogSize
	}
	return u.courseRepo.FindPublished(ctx, limit)
}

func (u *courseUsecase) Search(ctx context.Context, query string) ([]*domain.CourseResponse, error) {
	return u.courseRepo.Search(ctx, query)
}

func (u *courseUsecase) GetCourseSummary(ctx context.Context, courseID int64) (*domain.CourseResponse, error) {
	return u.courseRepo.FindByIDWithModules(ctx, courseID, 0)
}

func (u *courseUsecase) GetCategories(ctx context.Context) ([]*domain.Category, error) {
	return u.categoryRepo.FindAll(ctx)
}

func (u *courseUsecase) CreateCategory(ctx context.Context, name string) (*domain.Category, error) {
	cat := &domain.Category{Name: name}
	if err := u.categoryRepo.Insert(ctx, cat); err != nil {
		return nil, err
	}
	return cat, nil
}
