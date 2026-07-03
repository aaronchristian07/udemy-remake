package http

import "github.com/gin-gonic/gin"

func RegisterRoutes(router *gin.Engine, authHandler *AuthHandler) {
	authGroup := router.Group("/auth")
	{
		authGroup.POST("/register", authHandler.RegisterUser)
		authGroup.POST("/verify-otp", authHandler.VerifyCode)
	}
}
