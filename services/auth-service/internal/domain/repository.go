package domain

import "context"

type UserRepository interface {
	CreateUser(ctx context.Context, user *User) error
	FindByEmailOrUsername(ctx context.Context, identifier string) (*User, error)
	FindByID(ctx context.Context, id string) (*User, error)
	MarkVerified(ctx context.Context, email string) error
	UpdatePasswordHash(ctx context.Context, email, hash string) error
}
