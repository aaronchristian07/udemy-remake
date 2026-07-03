package cache

import (
	"context"
	"time"

	"auth-service/internal/domain"

	"github.com/redis/go-redis/v9"
)

type redisOTPStore struct {
	client *redis.Client
}

func NewRedisOTPStore(redisAddr string) domain.OTPStore {
	return &redisOTPStore{
		client: redis.NewClient(&redis.Options{
			Addr:         redisAddr,
			DialTimeout:  10 * time.Second,
			ReadTimeout:  30 * time.Second,
			WriteTimeout: 30 * time.Second,
			PoolSize:     10,
			PoolTimeout:  30 * time.Second,
		}),
	}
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
