package cache

import (
	"context"
	"fmt"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"

	"github.com/redis/go-redis/v9"
)

type redisRefreshStore struct {
	redisBase
}

func NewRedisRefreshStore(client redis.UniversalClient) domain.RefreshStore {
	return &redisRefreshStore{redisBase{client}}
}

func (r *redisRefreshStore) StoreRefreshToken(ctx context.Context, token, userID string, ttl time.Duration) error {
	err := r.client.Set(ctx, "refresh:"+token, userID, ttl).Err()
	return err
}

func (r *redisRefreshStore) GetRefreshToken(ctx context.Context, token string) (string, error) {
	val, err := r.client.Get(ctx, "refresh:"+token).Result()
	if err == redis.Nil {
		return "", fmt.Errorf("refresh token not found or expired")
	}
	return val, err
}

func (r *redisRefreshStore) DeleteRefreshToken(ctx context.Context, token string) error {
	return r.client.Del(ctx, "refresh:"+token).Err()
}
