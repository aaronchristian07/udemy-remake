package domain

import "context"

type UserSummary struct {
	UserID         int64
	Username       string
	Role           string
	ProfilePicture string
}

type AuthClient interface {
	ValidateToken(ctx context.Context, accessToken string) (userID int64, role string, jti string, valid bool, err error)
	FindUserByID(ctx context.Context, userID int64) (UserSummary, error)
}
