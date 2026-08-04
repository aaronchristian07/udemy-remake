package domain

import (
	"context"
)

type AuthUsecase interface {
	FindUserById(ctx context.Context, userID int64) (*UserProfile, error)
	CreateUser(ctx context.Context, req *CreateUserRequest) (*User, error)
	SendVerificationCode(ctx context.Context, email string) error
	VerifyCode(ctx context.Context, email, inputCode string) error
	IssueAuthTokens(ctx context.Context, userID, username, role string) (string, string, error)
	VerifyOTPAndIssueToken(ctx context.Context, email, inputCode string) (string, error)
	ValidateToken(ctx context.Context, accessToken string) (bool, string, string, string, error)
	ResetPassword(ctx context.Context, email, newPassword, tokenString string) error
	ChangePassword(ctx context.Context, email, newPassword string) error
	Login(ctx context.Context, identifier, password string) (*UserResponse, string, string, error)
	Refresh(ctx context.Context, refreshToken string) (string, error)
	Logout(ctx context.Context, refreshToken, accessToken string) error
	GoogleLogin(ctx context.Context, code string) (*UserResponse, string, string, error)
}
