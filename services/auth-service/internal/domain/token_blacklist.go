package domain

import (
	"context"
)

type TokenBlacklist interface {
	Blacklist(ctx context.Context, tokenString string, ttlSeconds int) error
	IsBlacklisted(ctx context.Context, tokenString string) (bool, error)
}
