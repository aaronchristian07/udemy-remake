package cache

import (
	"context"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"

	"github.com/redis/go-redis/v9"
)

type redisOTPStore struct {
	redisBase
}

func NewRedisOTPStore(client redis.UniversalClient) domain.OTPStore {
	return &redisOTPStore{redisBase{client}}
}

func (s *redisOTPStore) key(email string) string {
	return "otp:" + email
}

func (s *redisOTPStore) Set(ctx context.Context, email, code string, ttlSeconds int) error {
	return s.client.Set(ctx, s.key(email), code, time.Duration(ttlSeconds)*time.Second).Err()
}

func (s *redisOTPStore) Get(ctx context.Context, email string) (string, error) {
	return s.client.Get(ctx, s.key(email)).Result()
}

func (s *redisOTPStore) Delete(ctx context.Context, email string) error {
	return s.client.Del(ctx, s.key(email)).Err()
}
