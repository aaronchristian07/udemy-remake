package domain

import "context"

type UserRepository interface {
	CreateUser(ctx context.Context, user *User) error
	FindByEmailOrUsername(ctx context.Context, identifier string) (*User, error)
	FindByID(ctx context.Context, id int64) (*User, error)
	FindByGoogleID(ctx context.Context, googleID string) (*User, error)
	UpsertGoogleUser(ctx context.Context, user *User) error
	MarkVerified(ctx context.Context, email string) error
	UpdatePassword(ctx context.Context, email, hash string) error
	UpdateProfile(ctx context.Context, userID int64, updates map[string]interface{}) error
}
