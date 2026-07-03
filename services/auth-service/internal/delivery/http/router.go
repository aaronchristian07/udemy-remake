package http

import (
	"auth-service/internal/config"
	"auth-service/internal/delivery/http/middleware"

	"github.com/gin-gonic/gin"
)

func RegisterRoutes(router *gin.Engine, authHandler *AuthHandler, cfg config.Config) {
	authGroup := router.Group("/auth")
	{
		authGroup.POST("/register", authHandler.RegisterUser)
		authGroup.POST("/verify-otp", authHandler.VerifyCode)
		authGroup.POST("forgot-password", authHandler.SendOTPCode)
		authGroup.POST("/reset-password/verify-otp", authHandler.VerifyPasswordResetCode)
		authGroup.PATCH("/reset-password/change", middleware.JWTMiddleware(cfg.JWTSecret), authHandler.ResetPassword)
	}
}
