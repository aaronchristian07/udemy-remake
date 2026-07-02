package services

import (
	"auth-service/models"
	"auth-service/repositories"
	"context"
	"fmt"
	"math/rand"
	"time"

	"github.com/redis/go-redis/v9"
)

type AuthService struct {
	authRepo repositories.AuthRepository
	redis    redis.Client
	mailer   *Mailer
}

func NewAuthService(authRepo repositories.AuthRepository, redisUrl string, mailer *Mailer) *AuthService {
	return &AuthService{
		authRepo: authRepo,
		redis: *redis.NewClient(&redis.Options{
			Addr:         redisUrl,
			DialTimeout:  10 * time.Second,
			ReadTimeout:  30 * time.Second,
			WriteTimeout: 30 * time.Second,
			PoolSize:     10,
			PoolTimeout:  30 * time.Second,
		}),
		mailer: mailer,
	}
}

func (authService *AuthService) CreateUser(ctx context.Context, user *models.CreateUserRequest) (*models.User, error) {
	fmt.Printf("passwords: %s %s\n", user.Password, user.ConfirmPassword)
	if user.Password != user.ConfirmPassword {
		return nil, fmt.Errorf("Passwords don't match!")
	}

	newUser := &models.User{
		Username:    user.Username,
		Email:       user.Email,
		Password:    user.Password,
		Role:        "user",
		IsVerified:  false,
		DateOfBirth: user.DateOfBirth,
	}

	err := authService.authRepo.CreateUser(newUser)
	if err != nil {
		return nil, fmt.Errorf("[repo] Failed to create user")
	}

	fmt.Println("sending verification code")
	err = authService.SendVerificationCode(ctx, user.Email)
	if err != nil {
		return nil, fmt.Errorf("[repo] failed to send email: %s", err)
	}

	return newUser, nil
}

func (authService *AuthService) MarkVerified(ctx context.Context, email string) error {
	err := authService.authRepo.MarkVerified(email)
	if err != nil {
		return err
	}
	return nil
}

func (authService *AuthService) SendVerificationCode(ctx context.Context, email string) error {
	code := fmt.Sprintf("%06d", rand.Intn(1000000))
	key := "otp:" + email
	authService.redis.Set(ctx, key, code, 2*time.Minute)

	fmt.Println("sending otp")
	return authService.mailer.SendOTP(email, code)
}

func (authService *AuthService) VerifyCode(ctx context.Context, email, inputCode string) error {
	fmt.Printf("verifying email: %s with code: %s\n", email, inputCode)
	stored, err := authService.redis.Get(ctx, "otp:"+email).Result()
	if err != nil {
		return fmt.Errorf("[verifyCode] error: %s", err)
	}
	if stored != inputCode {
		return fmt.Errorf("Wrong verification code!")
	}

	err = authService.MarkVerified(ctx, email)
	if err != nil {
		return err
	}

	authService.redis.Del(ctx, "otp:"+email)
	return nil
}
