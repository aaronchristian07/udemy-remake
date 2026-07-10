package grpc

import (
	"context"
	"log"
	"strconv"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"

	pb "github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/pb"
)

type AuthServer struct {
	pb.UnimplementedAuthServiceServer
	usecase domain.AuthUsecase
}

func NewAuthServer(usecase domain.AuthUsecase) *AuthServer {
	return &AuthServer{usecase: usecase}
}

func (s *AuthServer) ValidateToken(ctx context.Context, req *pb.ValidateTokenRequest) (*pb.ValidateTokenResponse, error) {
	valid, userID, role, jti, err := s.usecase.ValidateToken(ctx, req.GetAccessToken())
	if err != nil {
		return &pb.ValidateTokenResponse{Valid: false}, nil
	}

	userIDInt, err := strconv.ParseInt(userID, 10, 64)
	if err != nil {
		log.Fatalf("failed to convert userID to int: %s", err)
	}

	return &pb.ValidateTokenResponse{
		Valid:  valid,
		UserId: userIDInt,
		Role:   role,
		Jti:    jti,
	}, nil
}

func (s *AuthServer) GetUser(ctx context.Context, req *pb.GetUserRequest) (*pb.GetUserResponse, error) {
	user, err := s.usecase.FindUserById(ctx, req.GetUserId())
	if err != nil {
		return nil, err
	}

	return &pb.GetUserResponse{
		UserId:         user.ID,
		Username:       user.Username,
		Role:           user.Role,
		ProfilePicture: *user.ProfilePic,
	}, nil
}
