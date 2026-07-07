package http

import (
	"auth-service/internal/config"
	"auth-service/internal/delivery/http/middleware"
	"auth-service/internal/domain"
	"auth-service/internal/usecase"

	"github.com/gin-gonic/gin"
)

func RegisterRoutes(router *gin.Engine, _ *usecase.AuthUsecase, authHandler *AuthHandler, tokenBlacklist domain.TokenBlacklist, cfg config.Config) {
	authGroup := router.Group("/auth")
	{
		authGroup.POST("/register", authHandler.RegisterUser)
		authGroup.POST("/verify-otp", authHandler.VerifyCode)
		authGroup.POST("forgot-password", authHandler.SendOTPCode)
		authGroup.POST("/reset-password/verify-otp", authHandler.VerifyPasswordResetCode)
		authGroup.PATCH("/reset-password/change", middleware.ResetTokenMiddleware(cfg.JWTSecret, tokenBlacklist), authHandler.ResetPassword)
		authGroup.POST("/login", authHandler.Login)
		authGroup.POST("/refresh", authHandler.Refresh)
		authGroup.POST("/logout", authHandler.Logout)
	}
}
