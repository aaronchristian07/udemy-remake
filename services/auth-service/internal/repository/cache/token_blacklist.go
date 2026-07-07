package cache

import (
	"context"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"

	"github.com/redis/go-redis/v9"
)

type redisTokenBlacklist struct {
	redisBase
}

func NewRedisTokenBlacklist(client redis.UniversalClient) domain.TokenBlacklist {
	return &redisTokenBlacklist{redisBase{client}}
}

func (tb *redisTokenBlacklist) Blacklist(ctx context.Context, tokenString string, ttlSeconds int) error {
	return tb.client.Set(ctx, tokenString, "blacklisted", time.Duration(ttlSeconds)*time.Second).Err()
}

func (tb *redisTokenBlacklist) IsBlacklisted(ctx context.Context, tokenString string) (bool, error) {
	result, err := tb.client.Get(ctx, tokenString).Result()
	if err == redis.Nil {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	if result == "blacklisted" {
		return true, nil
	}
	return false, nil
}
