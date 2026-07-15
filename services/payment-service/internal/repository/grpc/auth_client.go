package grpc

import (
	"context"
	"fmt"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
	authpb "github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/pb/auth"
)

type authGRPCClient struct {
	client authpb.AuthServiceClient
}

func NewAuthGRPCClient(client authpb.AuthServiceClient) domain.AuthClient {
	return &authGRPCClient{client: client}
}

func (c *authGRPCClient) ValidateToken(ctx context.Context, accessToken string) (int64, string, string, bool, error) {
	resp, err := c.client.ValidateToken(ctx, &authpb.ValidateTokenRequest{AccessToken: accessToken})
	if err != nil {
		return 0, "", "", false, err
	}
	return resp.UserId, resp.Role, resp.Jti, resp.Valid, nil
}

func (c *authGRPCClient) FindUserByID(ctx context.Context, userID int64) (domain.UserSummary, error) {
	resp, err := c.client.FindUserByID(ctx, &authpb.GetUserRequest{UserId: userID})
	if err != nil {
		return domain.UserSummary{}, fmt.Errorf("FindUserByID(%d): %w", userID, err)
	}
	return domain.UserSummary{
		UserID:         resp.UserId,
		Username:       resp.Username,
		Role:           resp.Role,
		ProfilePicture: resp.ProfilePicture,
	}, nil
}
