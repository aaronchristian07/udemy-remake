package domain

import "context"

type OTPStore interface {
	Set(ctx context.Context, email, code string, ttlSeconds int) error
	Get(ctx context.Context, email string) (string, error)
	Delete(ctx context.Context, email string) error
}
