package cache

import (
	"context"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
	"github.com/redis/go-redis/v9"
)

type trendingCache struct {
	client redis.UniversalClient
}

func NewTrendingStore(client redis.UniversalClient) domain.TrendingCache {
	return &trendingCache{client: client}
}

func (tc *trendingCache) Get(ctx context.Context, key string) (string, error) {
	result, err := tc.client.Get(ctx, key).Result()
	if err == redis.Nil {
		return "", nil
	}
	if err != nil {
		return "", err
	}
	return result, nil
}

func (tc *trendingCache) Set(ctx context.Context, key string, value string, ttl time.Duration) error {
	return tc.client.Set(ctx, key, value, ttl).Err()
}
