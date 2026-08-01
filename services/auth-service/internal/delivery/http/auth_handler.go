package http

import (
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"
	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/usecase"

	"github.com/gin-gonic/gin"
)

const refreshTokenMaxAge = 7 * 24 * 60 * 60

// const refreshTokenMaxAge = 45 // 45s for testing

type AuthHandler struct {
	authUsecase usecase.AuthUsecase
}

func NewAuthHandler(authUsecase usecase.AuthUsecase) *AuthHandler {
	return &AuthHandler{authUsecase: authUsecase}
}

func (h *AuthHandler) RegisterUser(ctx *gin.Context) {
	var form domain.CreateUserRequest
	if err := ctx.ShouldBindJSON(&form); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
		return
	}

	user, err := h.authUsecase.CreateUser(ctx.Request.Context(), &form)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	accessToken, refreshToken, err := h.authUsecase.IssueAuthTokens(ctx.Request.Context(), fmt.Sprintf("%d", user.ID), user.Username, user.Role)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	ctx.SetCookie("refresh_token", refreshToken, refreshTokenMaxAge, "/", "", true, true)
	ctx.JSON(http.StatusCreated, gin.H{
		"user":         domain.ToUserResponse(user),
		"access_token": accessToken,
	})
}

func (h *AuthHandler) FindUserById(ctx *gin.Context) {
	userIDStr := ctx.Query("user_id")
	if userIDStr == "" {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "missing user_id query parameter"})
		return
	}

	userID, err := strconv.ParseInt(userIDStr, 10, 64)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "invalid user_id"})
		return
	}

	user, err := h.authUsecase.FindUserById(ctx.Request.Context(), userID)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	if user == nil {
		ctx.JSON(http.StatusNotFound, gin.H{"message": "null user"})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{
		"profile": user,
	})
}

func (h *AuthHandler) VerifyCode(ctx *gin.Context) {
	var form domain.VerifyUserRequest
	if err := ctx.ShouldBindJSON(&form); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
		return
	}

	if err := h.authUsecase.VerifyCode(ctx.Request.Context(), form.Email, form.InputCode); err != nil {
		ctx.JSON(http.StatusUnauthorized, gin.H{"message": err.Error()})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{"message": "account verified"})
}

func (h *AuthHandler) VerifyPasswordResetCode(ctx *gin.Context) {
	var form domain.VerifyUserRequest
	if err := ctx.ShouldBindJSON(&form); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
		return
	}

	resetToken, err := h.authUsecase.VerifyOTPAndIssueToken(ctx.Request.Context(), form.Email, form.InputCode)
	if err != nil {
		ctx.JSON(http.StatusUnauthorized, gin.H{"message": err.Error()})
		return
	}
	ctx.JSON(200, gin.H{"reset_token": resetToken})
}

func (h *AuthHandler) ResetPassword(ctx *gin.Context) {
	var form domain.ResetPasswordRequest
	if err := ctx.ShouldBindJSON(&form); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
		return
	}

	emailAny, exists := ctx.Get("email")
	header := ctx.GetHeader("Authorization")
	tokenString := strings.TrimPrefix(header, "Bearer ")

	if !exists {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "Context data missing"})
		return
	}

	email, ok := emailAny.(string)
	if !ok {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "email in context is not a valid string"})
		return
	}

	if err := h.authUsecase.ResetPassword(ctx.Request.Context(), email, form.NewPassword, tokenString); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	user, accessToken, refreshToken, err := h.authUsecase.Login(ctx.Request.Context(), email, form.NewPassword)
	if err != nil {
		fmt.Printf("handler error: %s | %s\n", err, err.Error())
		ctx.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}

	ctx.SetCookie("refresh_token", refreshToken, refreshTokenMaxAge, "/", "", true, true)
	ctx.JSON(http.StatusCreated, gin.H{
		"user":         user,
		"access_token": accessToken,
	})
}

func (h *AuthHandler) ChangePassword(ctx *gin.Context) {
	var form domain.ChangePasswordRequest
	if err := ctx.ShouldBindJSON(&form); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
		return
	}

	if err := h.authUsecase.ChangePassword(ctx.Request.Context(), form.Email, form.NewPassword); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	ctx.JSON(http.StatusCreated, gin.H{
		"message": "password changed successfully",
	})
}

func (h *AuthHandler) UpdateProfile(ctx *gin.Context) {
	userIDStr := ctx.GetString("user_id")
	if userIDStr == "" {
		ctx.JSON(http.StatusUnauthorized, gin.H{"message": "user_id not found in context"})
		return
	}

	userID, err := strconv.ParseInt(userIDStr, 10, 64)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "invalid user_id"})
		return
	}

	var form domain.UpdateProfileRequest
	if err := ctx.ShouldBindJSON(&form); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
		return
	}

	if err := h.authUsecase.UpdateProfile(ctx.Request.Context(), userID, &form); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{
		"message": "profile updated successfully",
	})
}

func (h *AuthHandler) SendOTPCode(ctx *gin.Context) {
	var form domain.SendOTPRequest
	if err := ctx.ShouldBindJSON(&form); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
		return
	}

	if err := h.authUsecase.SendVerificationCode(ctx.Request.Context(), form.Email); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	ctx.JSON(http.StatusAccepted, gin.H{"message": "email sent"})
}

func (h *AuthHandler) Login(ctx *gin.Context) {
	var req domain.LoginRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		fmt.Println("bad request")
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	user, accessToken, refreshToken, err := h.authUsecase.Login(ctx.Request.Context(), req.Identifier, req.Password)
	if err != nil {
		fmt.Println("weird login")
		ctx.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}

	ctx.SetCookie("refresh_token", refreshToken, refreshTokenMaxAge, "/", "", true, true)
	ctx.JSON(http.StatusCreated, gin.H{
		"user":         user,
		"access_token": accessToken,
	})
}

func (h *AuthHandler) Refresh(ctx *gin.Context) {
	refreshToken, err := ctx.Cookie("refresh_token")
	if err != nil {
		ctx.JSON(http.StatusUnauthorized, gin.H{"error": fmt.Sprintf("missing refresh token: %s", err)})
		return
	}

	accessToken, err := h.authUsecase.Refresh(ctx.Request.Context(), refreshToken)
	if err != nil {
		ctx.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}

	ctx.JSON(http.StatusOK, gin.H{"access_token": accessToken})
}

func (h *AuthHandler) Logout(ctx *gin.Context) {
	refreshToken, err := ctx.Cookie("refresh_token")
	if err != nil {
		ctx.JSON(http.StatusUnauthorized, gin.H{"error": "missing refresh token"})
		return
	}

	accessToken := ""
	authHeader := ctx.GetHeader("Authorization")
	if strings.HasPrefix(authHeader, "Bearer ") {
		accessToken = strings.TrimPrefix(authHeader, "Bearer ")
	}

	if err := h.authUsecase.Logout(ctx.Request.Context(), refreshToken, accessToken); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	ctx.SetCookie("refresh_token", "", -1, "/", "", true, true)
	ctx.JSON(http.StatusOK, gin.H{"message": "logged out"})
}
