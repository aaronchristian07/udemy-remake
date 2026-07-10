package domain

type CreateUserRequest struct {
	Username        string `form:"username" json:"username" binding:"required"`
	Email           string `form:"email" json:"email" binding:"required,email"`
	Password        string `form:"password" json:"password" binding:"required"`
	ConfirmPassword string `form:"confirm_password" json:"confirm_password" binding:"required"`
	DateOfBirth     string `form:"date_of_birth" json:"date_of_birth" binding:"required"`
}

type LoginRequest struct {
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

type ChangePasswordRequest struct {
	Email       string `form:"email" json:"email" binding:"required"`
	NewPassword string `form:"new_password" json:"new_password" binding:"required"`
}

type AuthResponse struct {
	User        UserResponse `json:"user"`
	AccessToken string       `json:"access_token"`
}

type UserResponse struct {
	ID         int64   `json:"id"`
	Username   string  `json:"username"`
	Role       string  `json:"role"`
	ProfilePic *string `json:"profile_pic"`
}

type UserProfile struct {
	ID          int64   `json:"id"`
	Username    string  `json:"username"`
	Email       string  `json:"email"`
	Role        string  `json:"role"`
	ProfilePic  *string `json:"profile_pic"`
	DateOfBirth string  `json:"date_of_birth"`
}

func ToUserResponse(u *User) UserResponse {
	return UserResponse{
		ID:         u.ID,
		Username:   u.Username,
		Role:       u.Role,
		ProfilePic: u.ProfilePicture,
	}
}

func ToUserProfile(u *User) UserProfile {
	return UserProfile{
		ID:          u.ID,
		Username:    u.Username,
		Email:       u.Email,
		Role:        u.Role,
		ProfilePic:  u.ProfilePicture,
		DateOfBirth: u.DateOfBirth,
	}
}
