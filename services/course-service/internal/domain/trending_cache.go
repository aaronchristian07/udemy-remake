package domain

import (
	"context"
	"time"
)

type TrendingCache interface {
	Get(ctx context.Context, key string) (string, error)
	Set(ctx context.Context, key string, value string, ttl time.Duration) error
}
