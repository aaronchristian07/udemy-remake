package postgres

import (
	"context"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/domain"
	"gorm.io/gorm"
)

type LivestreamRepository struct {
	db *gorm.DB
}

func NewLivestreamRepository(db *gorm.DB) *LivestreamRepository {
	return &LivestreamRepository{db: db}
}

func (r *LivestreamRepository) Insert(ctx context.Context, ls *domain.Livestream) error {
	return r.db.WithContext(ctx).Create(ls).Error
}

func (r *LivestreamRepository) FindByID(ctx context.Context, id int64) (*domain.Livestream, error) {
	var ls domain.Livestream
	if err := r.db.WithContext(ctx).
		Where("id = ?", id).
		First(&ls).Error; err != nil {
		return nil, err
	}
	return &ls, nil
}

func (r *LivestreamRepository) FindActiveByLecturerID(ctx context.Context, lecturerID int64) (*domain.Livestream, error) {
	var ls domain.Livestream
	if err := r.db.WithContext(ctx).
		Where("lecturer_id = ? AND status = ?", lecturerID, "live").
		Order("created_at DESC").
		First(&ls).Error; err != nil {
		return nil, err
	}
	return &ls, nil
}

func (r *LivestreamRepository) FindByIDs(ctx context.Context, ids []int64) ([]domain.Livestream, error) {
	if len(ids) == 0 {
		return nil, nil
	}
	var rows []domain.Livestream
	if err := r.db.WithContext(ctx).
		Where("id IN ?", ids).
		Find(&rows).Error; err != nil {
		return nil, err
	}
	return rows, nil
}

func (r *LivestreamRepository) EndAllLiveByLecturerID(ctx context.Context, lecturerID int64, endedAt time.Time) error {
	return r.db.WithContext(ctx).
		Model(&domain.Livestream{}).
		Where("lecturer_id = ? AND status = ?", lecturerID, "live").
		Updates(map[string]interface{}{
			"status":   "ended",
			"ended_at": endedAt,
		}).Error
}

func (r *LivestreamRepository) UpdateRoomName(ctx context.Context, id int64, roomName string) error {
	return r.db.WithContext(ctx).
		Model(&domain.Livestream{}).
		Where("id = ?", id).
		Update("live_kit_room_name", roomName).Error
}

func (r *LivestreamRepository) UpdateThumbnailURL(ctx context.Context, id int64, thumbnailURL string) error {
	return r.db.WithContext(ctx).
		Model(&domain.Livestream{}).
		Where("id = ?", id).
		Update("thumbnail_url", thumbnailURL).Error
}

func (r *LivestreamRepository) UpdateStatusEnded(ctx context.Context, id int64, endedAt time.Time) error {
	return r.db.WithContext(ctx).
		Model(&domain.Livestream{}).
		Where("id = ?", id).
		Updates(map[string]interface{}{
			"status":   "ended",
			"ended_at": endedAt,
		}).Error
}

func (r *LivestreamRepository) SearchBM25(ctx context.Context, query string, limit int) ([]domain.Livestream, error) {
	var rows []domain.Livestream
	err := r.db.WithContext(ctx).Raw(`
		SELECT id, lecturer_id, lecturer_username, lecturer_profile_picture,
		       title, description, thumbnail_url, status, live_kit_room_name,
		       created_at, ended_at
		FROM (
			SELECT *,
			       (coalesce(title, '') || ' ' || coalesce(description, '')) <@> to_bm25query(?, 'idx_livestreams_bm25') AS bm25_dist
			FROM livestreams
			WHERE status = 'live'
		) ranked
		WHERE bm25_dist < 0
		ORDER BY bm25_dist
		LIMIT ?
	`, query, limit).Scan(&rows).Error
	return rows, err
}
