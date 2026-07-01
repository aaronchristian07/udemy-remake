package services

import (
	"auth-service/models"
	"auth-service/repositories"
	"fmt"
	"log"
)

type AuthService struct {
	authRepo repositories.AuthRepository
}

func NewAuthService(authRepo repositories.AuthRepository) *AuthService {
	return &AuthService{
		authRepo: authRepo,
	}
}

func (authService *AuthService) CreateUser(user *models.CreateUserRequest) (*models.User, error) {
	fmt.Printf("passwords: %s %s\n", user.Password, user.ConfirmPassword)
	if user.Password != user.ConfirmPassword {
		log.Println("passwords dont match")
		return nil, fmt.Errorf("Passwords don't match!")
	}

	newUser := &models.User{
		Username:    user.Username,
		Email:       user.Email,
		Password:    user.Password,
		DateOfBirth: user.DateOfBirth,
	}

	err := authService.authRepo.CreateUser(newUser)
	if err != nil {
		log.Println("[repo] failed to create user")
		return nil, fmt.Errorf("[repo] Failed to create user")
	}

	return newUser, nil
}
