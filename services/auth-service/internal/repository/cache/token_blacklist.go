package cache

import (
	"auth-service/internal/domain"
	"context"
	"fmt"
	"log"
	"time"

	"github.com/redis/go-redis/v9"
)

type redisTokenBlacklist struct {
	redisBase
}

func NewRedisTokenBlacklist(client *redis.Client) domain.TokenBlacklist {
	if client == nil {
		log.Fatal("client is nil for new token blacklist")
	} else {
		fmt.Println("client exists for new token blacklist")
	}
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
