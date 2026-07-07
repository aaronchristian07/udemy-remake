package middleware

import (
	"net/http"
	"strings"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"
	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/usecase"

	"github.com/gin-gonic/gin"
)

func JWTMiddleware(secret string, authUsecase usecase.AuthUsecase, blacklist domain.TokenBlacklist) gin.HandlerFunc {
	return func(ctx *gin.Context) {
		header := ctx.GetHeader("Authorization")
		if !strings.HasPrefix(header, "Bearer ") {
			ctx.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized. Please verify a new OTP."})
			return
		}

		tokenStr := strings.TrimPrefix(header, "Bearer ")
		valid, userID, role, _, err := authUsecase.ValidateToken(ctx, tokenStr)
		if err != nil {
			ctx.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Unauthorized. Error validating token."})
		}
		if !valid {
			ctx.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized. Invalid token."})
		}

		ctx.Set("user_id", userID)
		ctx.Set("role", role)
		ctx.Next()
	}
}
