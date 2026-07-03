package usecase

import (
	"context"
	"fmt"
	"math/rand"

	"auth-service/internal/domain"

	"golang.org/x/crypto/bcrypt"
)

const otpTTLSeconds = 120

type AuthUsecase interface {
	CreateUser(ctx context.Context, req *domain.CreateUserRequest) (*domain.User, error)
	SendVerificationCode(ctx context.Context, email string) error
	VerifyCode(ctx context.Context, email, inputCode string) error
}

type authUsecase struct {
	userRepo domain.UserRepository
	otpStore domain.OTPStore
	mailer   domain.Mailer
}

func NewAuthUsecase(userRepo domain.UserRepository, otpStore domain.OTPStore, mailer domain.Mailer) AuthUsecase {
	return &authUsecase{
		userRepo: userRepo,
		otpStore: otpStore,
		mailer:   mailer,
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
	return u.mailer.SendOTP(email, code)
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
