package usecase

import (
	"context"
	"fmt"
	"math/rand"
	"time"

	"auth-service/internal/config"
	"auth-service/internal/domain"

	jwt "github.com/golang-jwt/jwt/v5"

	"golang.org/x/crypto/bcrypt"
)

const otpTTLSeconds = 120
const tokenBlacklistTTL = 300

type AuthUsecase interface {
	CreateUser(ctx context.Context, req *domain.CreateUserRequest) (*domain.User, error)
	SendVerificationCode(ctx context.Context, email string) error
	VerifyCode(ctx context.Context, email, inputCode string) error
	VerifyOTPAndIssueToken(ctx context.Context, email, inputCode string) (string, error)
	ResetPassword(ctx context.Context, email, newPassword, tokenString string) error
}

type authUsecase struct {
	userRepo       domain.UserRepository
	otpStore       domain.OTPStore
	tokenBlacklist domain.TokenBlacklist
	mailer         domain.Mailer
	cfg            config.Config
}

func NewAuthUsecase(userRepo domain.UserRepository, otpStore domain.OTPStore, tokenBlacklist domain.TokenBlacklist, mailer domain.Mailer, cfg config.Config) AuthUsecase {
	return &authUsecase{
		userRepo:       userRepo,
		otpStore:       otpStore,
		tokenBlacklist: tokenBlacklist,
		mailer:         mailer,
		cfg:            cfg,
	}
}

func (u *authUsecase) CreateUser(ctx context.Context, req *domain.CreateUserRequest) (*domain.User, error) {
	if req.Password != req.ConfirmPassword {
		return nil, fmt.Errorf("passwords don't match")
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("failed to hash password: %w", err)
	}

	newUser := &domain.User{
		Username:    req.Username,
		Email:       req.Email,
		Password:    string(hash),
		Role:        "user",
		IsVerified:  false,
		DateOfBirth: req.DateOfBirth,
	}

	if err := u.userRepo.CreateUser(ctx, newUser); err != nil {
		return nil, fmt.Errorf("failed to create user: %w", err)
	}

	if err := u.SendVerificationCode(ctx, req.Email); err != nil {
		return nil, fmt.Errorf("user created but failed to send verification email: %w", err)
	}

	return newUser, nil
}

func (u *authUsecase) SendVerificationCode(ctx context.Context, email string) error {
	code := fmt.Sprintf("%06d", rand.Intn(1000000))
	err := u.otpStore.Set(ctx, email, code, otpTTLSeconds)
	if err != nil {
		return fmt.Errorf("failed to store otp: %w", err)
	}
	if err := u.mailer.SendOTP(email, code); err != nil {
		return fmt.Errorf("failed to send verification code: %w", err)
	}

	return nil
}

func (u *authUsecase) VerifyCode(ctx context.Context, email, inputCode string) error {
	stored, err := u.otpStore.Get(ctx, email)
	if err != nil {
		return fmt.Errorf("otp not found or expired: %w", err)
	}
	if stored != inputCode {
		return fmt.Errorf("wrong verification code")
	}
	if err := u.userRepo.MarkVerified(ctx, email); err != nil {
		return err
	}
	return u.otpStore.Delete(ctx, email)
}

func (u *authUsecase) VerifyOTPAndIssueToken(ctx context.Context, email, inputCode string) (string, error) {
	err := (*u).VerifyCode(ctx, email, inputCode)
	if err != nil {
		return "", fmt.Errorf("otp not found or expired: %w", err)
	}

	tokenString, err := (*u).CreatePasswordResetToken(email)
	if err != nil {
		return "", err
	}
	return tokenString, nil
}

func (u *authUsecase) CreatePasswordResetToken(email string) (string, error) {
	claims := jwt.MapClaims{
		"sub":     email,
		"iat":     time.Now().Unix(),
		"exp":     time.Now().Add(tokenBlacklistTTL * time.Second).Unix(),
		"purpose": "password_reset",
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	secretKey := []byte(u.cfg.JWTSecret)
	tokenString, err := token.SignedString(secretKey)
	if err != nil {
		return "", fmt.Errorf("failed to sign reset password token: %w", err)
	}

	return tokenString, nil
}

func (u *authUsecase) ResetPassword(ctx context.Context, email, newPassword, tokenString string) error {
	hash, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		return fmt.Errorf("failed to hash password: %w", err)
	}

	if err := u.userRepo.UpdatePassword(ctx, email, string(hash)); err != nil {
		return err
	}

	if err := u.tokenBlacklist.Blacklist(ctx, tokenString, tokenBlacklistTTL); err != nil {
		return err
	}

	return nil
}
