package usecase

import (
	"context"
	"fmt"
	"io"
	"log"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/config"
	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/domain"
)

type LivestreamUsecase struct {
	repo           domain.LivestreamRepository
	viewerRepo     domain.ViewerCountRepository
	authClient     domain.AuthClient
	lkRoomClient   domain.LiveKitRoomClient
	lkTokenIssuer  domain.LiveKitTokenIssuer
	uploadStorage  domain.StorageRepository
	presignStorage domain.StorageRepository
	cfg            *config.Config
}

func NewLivestreamUsecase(
	repo domain.LivestreamRepository,
	viewerRepo domain.ViewerCountRepository,
	authClient domain.AuthClient,
	lkRoomClient domain.LiveKitRoomClient,
	lkTokenIssuer domain.LiveKitTokenIssuer,
	uploadStorage domain.StorageRepository,
	presignStorage domain.StorageRepository,
	cfg *config.Config,
) domain.LivestreamUsecase {
	return &LivestreamUsecase{
		repo:           repo,
		viewerRepo:     viewerRepo,
		authClient:     authClient,
		lkRoomClient:   lkRoomClient,
		lkTokenIssuer:  lkTokenIssuer,
		uploadStorage:  uploadStorage,
		presignStorage: presignStorage,
		cfg:            cfg,
	}
}

func (u *LivestreamUsecase) StartLivestream(
	ctx context.Context,
	lecturerID int64,
	in domain.StartLivestreamRequest,
	file io.Reader,
	size int64,
	filename, contentType string,
) (*domain.StartLivestreamResponse, error) {
	lecturer, err := u.authClient.FindUserByID(ctx, lecturerID)
	if err != nil {
		return nil, fmt.Errorf("fetch lecturer: %w", err)
	}

	ls := &domain.Livestream{
		LecturerID:             lecturerID,
		LecturerUsername:       lecturer.Username,
		LecturerProfilePicture: lecturer.ProfilePicture,
		Title:                  in.Title,
		Description:            in.Description,
		Status:                 "live",
		CreatedAt:              time.Now(),
	}

	if err := u.repo.Insert(ctx, ls); err != nil {
		return nil, fmt.Errorf("insert livestream: %w", err)
	}

	if err := u.viewerRepo.Register(ctx, ls.ID); err != nil {
		return nil, fmt.Errorf("register viewer count: %w", err)
	}

	if file != nil {
		key := domain.ThumbnailKey(ls.ID, filename)
		if err := u.uploadStorage.Upload(ctx, key, file, size, contentType); err != nil {
			return nil, err
		}
		if err := u.repo.UpdateThumbnailURL(ctx, ls.ID, key); err != nil {
			return nil, fmt.Errorf("update thumbnail: %w", err)
		}
		ls.ThumbnailURL = key
	}

	roomName := fmt.Sprintf("livestream-%d", ls.ID)
	if err := u.repo.UpdateRoomName(ctx, ls.ID, roomName); err != nil {
		return nil, fmt.Errorf("update room name: %w", err)
	}
	ls.LiveKitRoomName = roomName

	if err := u.lkRoomClient.CreateRoom(ctx, roomName, 300, 60); err != nil {
		return nil, fmt.Errorf("create livekit room: %w", err)
	}

	token, err := u.lkTokenIssuer.LecturerToken(roomName, lecturerID, lecturer.Username)
	if err != nil {
		return nil, fmt.Errorf("mint lecturer token: %w", err)
	}

	return &domain.StartLivestreamResponse{
		ID:                     ls.ID,
		Title:                  ls.Title,
		Description:            ls.Description,
		ThumbnailURL:           ls.ThumbnailURL,
		Status:                 ls.Status,
		LecturerUsername:       ls.LecturerUsername,
		LecturerProfilePicture: ls.LecturerProfilePicture,
		LiveKitURL:             u.cfg.LiveKitPublicURL,
		LiveKitToken:           token,
		CreatedAt:              ls.CreatedAt,
	}, nil
}

// ResumeLivestream hands the lecturer back a publish-capable credential for the
// stream they are already broadcasting, so a page refresh (or a reopened tab)
// rejoins the same room instead of starting over. Postgres is the source of
// truth here — nothing is trusted from the client.
func (u *LivestreamUsecase) ResumeLivestream(ctx context.Context, lecturerID int64) (*domain.StartLivestreamResponse, error) {
	ls, err := u.repo.FindActiveByLecturerID(ctx, lecturerID)
	if err != nil {
		return nil, domain.ErrNotFound
	}

	roomName := ls.LiveKitRoomName
	if roomName == "" {
		roomName = fmt.Sprintf("livestream-%d", ls.ID)
		if err := u.repo.UpdateRoomName(ctx, ls.ID, roomName); err != nil {
			return nil, fmt.Errorf("update room name: %w", err)
		}
	}

	// Idempotent: returns the existing room, or re-creates one already reaped
	// after its empty timeout.
	if err := u.lkRoomClient.CreateRoom(ctx, roomName, 300, 60); err != nil {
		return nil, fmt.Errorf("ensure livekit room: %w", err)
	}

	// The lecturer identity is stable, so a still-registered session from before
	// the refresh would make the incoming join a duplicate and get one of the two
	// evicted. Drop the stale one first so the rejoin is unambiguous.
	identity := fmt.Sprintf("lecturer:%d", lecturerID)
	if err := u.lkRoomClient.RemoveParticipant(ctx, roomName, identity); err != nil {
		log.Printf("livestream-service: remove stale participant %s in %s: %v", identity, roomName, err)
	}

	lecturer, err := u.authClient.FindUserByID(ctx, lecturerID)
	if err != nil {
		return nil, fmt.Errorf("fetch lecturer: %w", err)
	}

	token, err := u.lkTokenIssuer.LecturerToken(roomName, lecturerID, lecturer.Username)
	if err != nil {
		return nil, fmt.Errorf("mint lecturer token: %w", err)
	}

	return &domain.StartLivestreamResponse{
		ID:                     ls.ID,
		Title:                  ls.Title,
		Description:            ls.Description,
		ThumbnailURL:           u.presignThumbnail(ctx, ls.ThumbnailURL),
		Status:                 ls.Status,
		LecturerUsername:       ls.LecturerUsername,
		LecturerProfilePicture: ls.LecturerProfilePicture,
		LiveKitURL:             u.cfg.LiveKitPublicURL,
		LiveKitToken:           token,
		CreatedAt:              ls.CreatedAt,
	}, nil
}

func (u *LivestreamUsecase) presignThumbnail(ctx context.Context, key string) string {
	if key == "" {
		return ""
	}
	url, err := u.presignStorage.Presign(ctx, key, 24*time.Hour)
	if err != nil {
		return ""
	}
	return url
}

func (u *LivestreamUsecase) Browse(ctx context.Context, query string) ([]domain.LivestreamListItem, error) {
	if query != "" {
		return u.browseSearch(ctx, query)
	}
	return u.browseTop10(ctx)
}

func (u *LivestreamUsecase) browseTop10(ctx context.Context) ([]domain.LivestreamListItem, error) {
	top, err := u.viewerRepo.Top10(ctx)
	if err != nil {
		return nil, fmt.Errorf("viewer top10: %w", err)
	}
	if len(top) == 0 {
		return []domain.LivestreamListItem{}, nil
	}

	ids := make([]int64, len(top))
	countByID := make(map[int64]int64, len(top))
	for i, vc := range top {
		ids[i] = vc.StreamID
		countByID[vc.StreamID] = vc.Count
	}

	rows, err := u.repo.FindByIDs(ctx, ids)
	if err != nil {
		return nil, fmt.Errorf("hydrate livestreams: %w", err)
	}

	byID := make(map[int64]domain.Livestream, len(rows))
	for _, r := range rows {
		byID[r.ID] = r
	}

	items := make([]domain.LivestreamListItem, 0, len(ids))
	for _, id := range ids {
		ls, ok := byID[id]
		if !ok {
			continue
		}
		items = append(items, domain.LivestreamListItem{
			ID:                     ls.ID,
			Title:                  ls.Title,
			ThumbnailURL:           u.presignThumbnail(ctx, ls.ThumbnailURL),
			LecturerUsername:       ls.LecturerUsername,
			LecturerProfilePicture: ls.LecturerProfilePicture,
			Status:                 ls.Status,
			ViewerCount:            countByID[id],
		})
	}
	return items, nil
}

func (u *LivestreamUsecase) browseSearch(ctx context.Context, query string) ([]domain.LivestreamListItem, error) {
	rows, err := u.repo.SearchBM25(ctx, query, 10)
	if err != nil {
		return nil, fmt.Errorf("bm25 search: %w", err)
	}
	items := make([]domain.LivestreamListItem, len(rows))
	for i, ls := range rows {
		items[i] = domain.LivestreamListItem{
			ID:                     ls.ID,
			Title:                  ls.Title,
			ThumbnailURL:           u.presignThumbnail(ctx, ls.ThumbnailURL),
			LecturerUsername:       ls.LecturerUsername,
			LecturerProfilePicture: ls.LecturerProfilePicture,
			Status:                 ls.Status,
			ViewerCount:            0,
		}
	}
	return items, nil
}

func (u *LivestreamUsecase) GetByID(ctx context.Context, id int64) (*domain.LivestreamDetail, error) {
	ls, err := u.repo.FindByID(ctx, id)
	if err != nil {
		return nil, domain.ErrNotFound
	}
	if ls.Status == "ended" {
		return nil, domain.ErrAlreadyEnded
	}

	var viewerCount int64
	top, err := u.viewerRepo.Top10(ctx)
	if err == nil {
		for _, vc := range top {
			if vc.StreamID == id {
				viewerCount = vc.Count
				break
			}
		}
	}

	return &domain.LivestreamDetail{
		ID:                     ls.ID,
		Title:                  ls.Title,
		Description:            ls.Description,
		ThumbnailURL:           u.presignThumbnail(ctx, ls.ThumbnailURL),
		LecturerID:             ls.LecturerID,
		LecturerUsername:       ls.LecturerUsername,
		LecturerProfilePicture: ls.LecturerProfilePicture,
		Status:                 ls.Status,
		ViewerCount:            viewerCount,
		CreatedAt:              ls.CreatedAt,
		EndedAt:                ls.EndedAt,
	}, nil
}

func (u *LivestreamUsecase) IssueViewerToken(ctx context.Context, id int64, userID int64) (*domain.TokenResponse, error) {
	ls, err := u.repo.FindByID(ctx, id)
	if err != nil {
		return nil, domain.ErrNotFound
	}
	if ls.Status == "ended" {
		return nil, domain.ErrAlreadyEnded
	}

	viewer, err := u.authClient.FindUserByID(ctx, userID)
	if err != nil {
		return nil, fmt.Errorf("fetch viewer: %w", err)
	}

	token, err := u.lkTokenIssuer.ViewerToken(ls.LiveKitRoomName, userID, viewer.Username)
	if err != nil {
		return nil, fmt.Errorf("mint viewer token: %w", err)
	}
	return &domain.TokenResponse{
		LiveKitURL:   u.cfg.LiveKitPublicURL,
		LiveKitToken: token,
	}, nil
}

func (u *LivestreamUsecase) EndLivestream(ctx context.Context, id int64, requesterID int64) error {
	ls, err := u.repo.FindByID(ctx, id)
	if err != nil {
		return domain.ErrNotFound
	}
	if ls.Status == "ended" {
		return domain.ErrAlreadyEnded
	}
	if ls.LecturerID != requesterID {
		return domain.ErrForbidden
	}

	if err := u.lkRoomClient.DeleteRoom(ctx, ls.LiveKitRoomName); err != nil {
		_ = err
	}

	now := time.Now()
	if err := u.repo.UpdateStatusEnded(ctx, id, now); err != nil {
		return fmt.Errorf("mark ended: %w", err)
	}
	_ = u.viewerRepo.Remove(ctx, id)
	return nil
}

func (u *LivestreamUsecase) EnsureEnded(ctx context.Context, id int64) error {
	ls, err := u.repo.FindByID(ctx, id)
	if err != nil {
		return nil
	}
	if ls.Status == "ended" {
		return nil
	}

	now := time.Now()
	if err := u.repo.UpdateStatusEnded(ctx, id, now); err != nil {
		return fmt.Errorf("ensure ended: %w", err)
	}
	_ = u.viewerRepo.Remove(ctx, id)
	return nil
}
