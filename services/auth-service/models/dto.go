package models

import "time"

type CreateUserRequest struct {
	Username        string `form:"username" json:"username"`
	Email           string `form:"email" json:"email"`
	Password        string `form:"password" json:"password"`
	ConfirmPassword string `form:"confirm_password" json:"confirm_password"`
	DateOfBirth     string `form:"date_of_birth" json:"date_of_birth"`
}

type LoginUserRequest struct {
	Identifier string `form:"identifier" json:"identifier"`
	Password   string `form:"password" json:"password"`
}

type VerifyUserRequest struct {
	Email     string `form:"id" json:"email"`
	InputCode string `form:"input_code" json:"input_code"`
}

type AuthResponse struct {
	User        UserResponse `form:"user" json:"user"`
	AccessToken string       `form:"access_token" json:"access_token"`
}

type UserResponse struct {
	ID          string    `json:"id"`
	Username    string    `json:"username"`
	Email       string    `json:"email"`
	Role        string    `json:"role"`
	DateOfBirth time.Time `json:"date_of_birth"`
	ProfilePic  string    `json:"profile_pic"`
	IsVerified  bool      `json:"is_verified"`
	CreatedAt   time.Time `json:"created_at"`
}
