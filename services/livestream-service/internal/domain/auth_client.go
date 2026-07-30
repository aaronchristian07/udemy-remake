package domain

import (
	"context"

	authpb "github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/pb/auth"
)

type UserSummary struct {
	UserID         int64
	Username       string
	Role           string
	ProfilePicture string
}

type AuthClient interface {
	ValidateToken(ctx context.Context, accessToken string) (*authpb.ValidateTokenResponse, error)
	FindUserByID(ctx context.Context, userID int64) (UserSummary, error)
}
