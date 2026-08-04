package redis

import (
	"context"
	"strconv"

	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/domain"
	"github.com/redis/go-redis/v9"
)

const viewersKey = "livestream:viewers"

type ViewerCountRepository struct {
	client *redis.ClusterClient
}

func NewViewerCountRepository(client *redis.ClusterClient) *ViewerCountRepository {
	return &ViewerCountRepository{client: client}
}

func (r *ViewerCountRepository) Register(ctx context.Context, streamID int64) error {
	return r.client.ZAddNX(ctx, viewersKey, redis.Z{
		Score:  0,
		Member: strconv.FormatInt(streamID, 10),
	}).Err()
}

func (r *ViewerCountRepository) Join(ctx context.Context, streamID int64) error {
	return r.client.ZIncrBy(ctx, viewersKey, 1, strconv.FormatInt(streamID, 10)).Err()
}

func (r *ViewerCountRepository) Leave(ctx context.Context, streamID int64) error {
	return r.client.ZIncrBy(ctx, viewersKey, -1, strconv.FormatInt(streamID, 10)).Err()
}

func (r *ViewerCountRepository) Top10(ctx context.Context) ([]domain.ViewerCount, error) {
	zs, err := r.client.ZRevRangeWithScores(ctx, viewersKey, 0, 9).Result()
	if err != nil {
		return nil, err
	}
	result := make([]domain.ViewerCount, 0, len(zs))
	for _, z := range zs {
		id, err := strconv.ParseInt(z.Member.(string), 10, 64)
		if err != nil {
			continue
		}
		count := int64(z.Score)
		if count < 0 {
			count = 0
		}
		result = append(result, domain.ViewerCount{StreamID: id, Count: count})
	}
	return result, nil
}

func (r *ViewerCountRepository) Count(ctx context.Context, streamID int64) (int64, error) {
	score, err := r.client.ZScore(ctx, viewersKey, strconv.FormatInt(streamID, 10)).Result()
	if err != nil {
		if err == redis.Nil {
			return 0, nil
		}
		return 0, err
	}
	count := int64(score)
	if count < 0 {
		count = 0
	}
	return count, nil
}

func (r *ViewerCountRepository) CountMany(ctx context.Context, streamIDs []int64) (map[int64]int64, error) {
	result := make(map[int64]int64, len(streamIDs))
	if len(streamIDs) == 0 {
		return result, nil
	}

	members := make([]string, len(streamIDs))
	for i, id := range streamIDs {
		members[i] = strconv.FormatInt(id, 10)
	}

	scores, err := r.client.ZMScore(ctx, viewersKey, members...).Result()
	if err != nil {
		return nil, err
	}
	for i, score := range scores {
		count := int64(score)
		if count < 0 {
			count = 0
		}
		result[streamIDs[i]] = count
	}
	return result, nil
}

func (r *ViewerCountRepository) Remove(ctx context.Context, streamID int64) error {
	return r.client.ZRem(ctx, viewersKey, strconv.FormatInt(streamID, 10)).Err()
}
