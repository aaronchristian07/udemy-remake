package models

type CreateUserRequest struct {
	Username        string `form:"username" json:"username"`
	Email           string `form:"email" json:"email"`
	Password        string `form:"password" json:"password"`
	ConfirmPassword string `form:"confirm_password" json:"confirm_password"`
	DateOfBirth     string `form:"date_of_birth" json:"date_of_birth"`
}

type LoginUserRequest struct {
	Identifier string `form:"identifier"`
	Password   string `form:"password"`
}

type AuthResponse struct {
	User        User   `form:"user"`
	AccessToken string `form:"access_token"`
}
