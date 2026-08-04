package usecase

import (
	"context"
	"errors"
	"fmt"
	"io"
	"log"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
)

const embedTimeout = 5 * time.Minute

const embedURLTTL = 10 * time.Minute

type documentUsecase struct {
	courseRepo    domain.CourseRepository
	componentRepo domain.ComponentRepository
	enrollRepo    domain.EnrollmentRepository
	uploadStorage domain.StorageRepository
	aiClient      domain.AIClient
}

func NewDocumentUsecase(
	courseRepo domain.CourseRepository,
	componentRepo domain.ComponentRepository,
	enrollRepo domain.EnrollmentRepository,
	uploadStorage domain.StorageRepository,
	aiClient domain.AIClient,
) domain.DocumentUsecase {
	return &documentUsecase{
		courseRepo:    courseRepo,
		componentRepo: componentRepo,
		enrollRepo:    enrollRepo,
		uploadStorage: uploadStorage,
		aiClient:      aiClient,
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

	u.triggerEmbedding(courseID, componentID, key)

	return key, nil
}

func (u *documentUsecase) triggerEmbedding(courseID, componentID int64, key string) {
	if u.aiClient == nil {
		return
	}

	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), embedTimeout)
		defer cancel()

		url, err := u.uploadStorage.Presign(ctx, key, embedURLTTL)
		if err != nil {
			log.Printf("embed document %d: presign failed: %v", componentID, err)
			u.markEmbedFailed(componentID)
			return
		}

		if err := u.aiClient.EmbedDocument(ctx, courseID, componentID, url); err != nil {
			log.Printf("embed document %d: %v", componentID, err)
			u.markEmbedFailed(componentID)
			return
		}

		if err := u.componentRepo.UpdateEmbedStatus(ctx, componentID, domain.EmbedStatusEmbedded); err != nil {
			log.Printf("embed document %d: mark embedded failed: %v", componentID, err)
		}

		log.Printf("embed document %d (course %d): indexed", componentID, courseID)
	}()
}

func (u *documentUsecase) markEmbedFailed(componentID int64) {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := u.componentRepo.UpdateEmbedStatus(ctx, componentID, domain.EmbedStatusFailed); err != nil {
		log.Printf("embed document %d: mark failed failed: %v", componentID, err)
	}
}

func (u *documentUsecase) RetryPendingEmbeddings(ctx context.Context) {
	if u.aiClient == nil {
		return
	}

	pending, err := u.componentRepo.FindPendingEmbeds(ctx)
	if err != nil {
		log.Printf("retry pending embeddings: query failed: %v", err)
		return
	}
	if len(pending) == 0 {
		return
	}

	log.Printf("retry pending embeddings: %d document(s) to index", len(pending))
	for _, p := range pending {
		key := domain.DocumentKey(p.CourseID, p.ModuleID, p.ComponentID, p.StoredFilename)
		u.triggerEmbedding(p.CourseID, p.ComponentID, key)
	}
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
