package http

import (
	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/config"
	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/delivery/http/middleware"
	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"
	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/usecase"

	"github.com/gin-gonic/gin"
)

func RegisterRoutes(router *gin.Engine, authUsecase usecase.AuthUsecase, authHandler *AuthHandler, profileHandler *ProfileHandler, tokenBlacklist domain.TokenBlacklist, cfg config.Config) {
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
		authGroup.GET("/google", authHandler.GoogleOAuthRedirect)
		authGroup.GET("/google/callback", authHandler.GoogleOAuthCallback)
	}

	protectedGroup := router.Group("", middleware.JWTMiddleware(cfg.JWTSecret, authUsecase, tokenBlacklist))
	{
		protectedGroup.GET("/profile", authHandler.FindUserById)
		protectedGroup.PATCH("/profile", authHandler.UpdateProfile)
		protectedGroup.PATCH("/change-password", authHandler.ChangePassword)
		protectedGroup.POST("/profile/picture", profileHandler.UploadProfilePicture)
	}
}
