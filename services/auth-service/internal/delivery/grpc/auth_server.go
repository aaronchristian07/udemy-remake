package grpc

import (
	"context"
	"fmt"
	"strconv"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"

	authpb "github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/pb/auth"
)

type AuthServer struct {
	authpb.UnimplementedAuthServiceServer
	usecase domain.AuthUsecase
}

func NewAuthServer(usecase domain.AuthUsecase) *AuthServer {
	return &AuthServer{usecase: usecase}
}

func (s *AuthServer) ValidateToken(ctx context.Context, req *authpb.ValidateTokenRequest) (*authpb.ValidateTokenResponse, error) {
	valid, userID, role, jti, err := s.usecase.ValidateToken(ctx, req.GetAccessToken())
	if err != nil {
		fmt.Printf("auth server error on token validation: %s | %s\n", err, err.Error())
		return &authpb.ValidateTokenResponse{Valid: false}, nil
	}

	userIDInt, err := strconv.ParseInt(userID, 10, 64)
	if err != nil {
		fmt.Printf("auth server error on userID parsing: %s | %s\n", err, err.Error())
		return &authpb.ValidateTokenResponse{Valid: false}, nil
	}

	return &authpb.ValidateTokenResponse{
		Valid:  valid,
		UserId: userIDInt,
		Role:   role,
		Jti:    jti,
	}, nil
}

func (s *AuthServer) FindUserByID(ctx context.Context, req *authpb.GetUserRequest) (*authpb.GetUserResponse, error) {
	user, err := s.usecase.FindUserById(ctx, req.GetUserId())
	if err != nil {
		return nil, err
	}

	return &authpb.GetUserResponse{
		UserId:         user.ID,
		Username:       user.Username,
		Role:           user.Role,
		ProfilePicture: *user.ProfilePic,
	}, nil
}
