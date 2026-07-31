package usecase

import (
	"context"
	"errors"
	"fmt"
	"io"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
)

type documentUsecase struct {
	courseRepo    domain.CourseRepository
	componentRepo domain.ComponentRepository
	enrollRepo    domain.EnrollmentRepository
	uploadStorage domain.StorageRepository
}

func NewDocumentUsecase(
	courseRepo domain.CourseRepository,
	componentRepo domain.ComponentRepository,
	enrollRepo domain.EnrollmentRepository,
	uploadStorage domain.StorageRepository,
) domain.DocumentUsecase {
	return &documentUsecase{
		courseRepo:    courseRepo,
		componentRepo: componentRepo,
		enrollRepo:    enrollRepo,
		uploadStorage: uploadStorage,
	}
}

func (u *documentUsecase) UploadDocument(
	ctx context.Context,
	componentID int64,
	courseID int64,
	moduleID int64,
	lecturerID int64,
	filename string,
	body io.Reader,
	size int64,
	contentType string,
) (string, error) {
	course, err := u.courseRepo.FindByIDCatalog(ctx, courseID)
	if err != nil {
		return "", err
	}
	if course.LecturerID != lecturerID {
		return "", errors.New("forbidden")
	}

	key := domain.DocumentKey(courseID, moduleID, componentID, filename)
	if err := u.uploadStorage.Upload(ctx, key, body, size, contentType); err != nil {
		return "", fmt.Errorf("upload document: %w", err)
	}

	if err := u.componentRepo.SetStoredFilename(ctx, componentID, filename); err != nil {
		return "", fmt.Errorf("set stored filename: %w", err)
	}

	if err := u.componentRepo.UpdateStatus(ctx, componentID, domain.ComponentStatusReady); err != nil {
		_ = err
	}

	return key, nil
}

func (u *documentUsecase) DownloadDocument(
	ctx context.Context,
	componentID, courseID, moduleID, userID int64,
	role string,
) (io.ReadCloser, int64, string, string, error) {
	if role == "user" {
		enrolled, err := u.enrollRepo.IsEnrolled(ctx, userID, courseID)
		if err != nil || !enrolled {
			return nil, 0, "", "", errors.New("forbidden")
		}
	}

	component, _, err := u.componentRepo.FindByIDWithModule(ctx, componentID)
	if err != nil {
		return nil, 0, "", "", err
	}

	key := domain.DocumentKey(courseID, moduleID, componentID, component.StoredFilename)
	body, size, contentType, err := u.uploadStorage.Download(ctx, key)
	if err != nil {
		return nil, 0, "", "", fmt.Errorf("download document: %w", err)
	}
	return body, size, contentType, component.StoredFilename, nil
}

func (u *documentUsecase) GetDocumentURL(
	ctx context.Context,
	componentID int64,
	courseID int64,
	moduleID int64,
	userID int64,
	role string,
) (string, string, error) {
	if role == "user" {
		enrolled, err := u.enrollRepo.IsEnrolled(ctx, userID, courseID)
		if err != nil || !enrolled {
			return "", "", errors.New("forbidden")
		}
	}

	component, _, err := u.componentRepo.FindByIDWithModule(ctx, componentID)
	if err != nil {
		return "", "", err
	}

	key := domain.DocumentKey(courseID, moduleID, componentID, component.StoredFilename)
	url, err := u.uploadStorage.Presign(ctx, key, 60*time.Second)
	if err != nil {
		return "", "", err
	}
	return url, component.StoredFilename, nil
}
