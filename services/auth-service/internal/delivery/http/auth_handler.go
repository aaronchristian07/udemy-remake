package http

import (
	"net/http"
	"strings"

	"auth-service/internal/domain"
	"auth-service/internal/usecase"

	"github.com/gin-gonic/gin"
)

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

	ctx.JSON(http.StatusCreated, gin.H{
		"message": "successfully created user, verification code sent",
		"data":    domain.ToUserResponse(user),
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
	newPassword := form.NewPassword

	email, exists := ctx.Get("email")
	header := ctx.GetHeader("Authorization")
	tokenString := strings.TrimPrefix(header, "Bearer ")

	if !exists {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "Context data missing"})
		return
	}

	if err := h.authUsecase.ResetPassword(ctx.Request.Context(), email.(string), newPassword, tokenString); err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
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
}
