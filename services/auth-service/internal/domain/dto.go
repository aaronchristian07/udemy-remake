package domain

import "time"

type CreateUserRequest struct {
	Username        string `form:"username" json:"username" binding:"required"`
	Email           string `form:"email" json:"email" binding:"required,email"`
	Password        string `form:"password" json:"password" binding:"required"`
	ConfirmPassword string `form:"confirm_password" json:"confirm_password" binding:"required"`
	DateOfBirth     string `form:"date_of_birth" json:"date_of_birth" binding:"required"`
}

type LoginUserRequest struct {
	Identifier string `form:"identifier" json:"identifier" binding:"required"`
	Password   string `form:"password" json:"password" binding:"required"`
}

type VerifyUserRequest struct {
	Email     string `form:"email" json:"email" binding:"required,email"`
	InputCode string `form:"input_code" json:"input_code" binding:"required,len=6"`
}

type SendOTPRequest struct {
	Email string `form:"email" json:"email" binding:"required,email"`
}

type ResetPasswordRequest struct {
	NewPassword string `form:"new_password" json:"new_password" binding:"required"`
}

type AuthResponse struct {
	User        UserResponse `json:"user"`
	AccessToken string       `json:"access_token"`
}

type UserResponse struct {
	ID          int32     `json:"id"`
	Username    string    `json:"username"`
	Email       string    `json:"email"`
	Role        string    `json:"role"`
	DateOfBirth string    `json:"date_of_birth"`
	ProfilePic  *string   `json:"profile_pic"`
	IsVerified  bool      `json:"is_verified"`
	CreatedAt   time.Time `json:"created_at"`
}

func ToUserResponse(u *User) UserResponse {
	return UserResponse{
		ID:          u.ID,
		Username:    u.Username,
		Email:       u.Email,
		Role:        u.Role,
		DateOfBirth: u.DateOfBirth,
		ProfilePic:  u.ProfilePicture,
		IsVerified:  u.IsVerified,
		CreatedAt:   u.CreatedAt,
	}
}
