package middleware

import (
	"fmt"
	"net/http"
	"strings"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

func ResetTokenMiddleware(secret string, tokenBlacklist domain.TokenBlacklist) gin.HandlerFunc {
	return func(ctx *gin.Context) {
		header := ctx.GetHeader("Authorization")
		if !strings.HasPrefix(header, "Bearer ") {
			ctx.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"message": "missing token"})
			return
		}

		tokenStr := strings.TrimPrefix(header, "Bearer ")
		claims := jwt.MapClaims{}

		token, err := jwt.ParseWithClaims(tokenStr, &claims, func(t *jwt.Token) (interface{}, error) {
			return []byte(secret), nil
		})
		if err != nil || !token.Valid {
			ctx.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"message": "invalid token"})
			return
		}

		isBlacklisted, err := tokenBlacklist.IsBlacklisted(ctx.Request.Context(), tokenStr)
		if err != nil {
			ctx.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"message": fmt.Sprintf("token validation failed: %s", err.Error())})
			return
		}
		if isBlacklisted {
			ctx.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"message": "token already used"})
			return
		}

		purpose, ok := claims["purpose"].(string)
		fmt.Printf("Purpose: `%s`\n", purpose)
		if !ok || purpose != "password_reset" {
			ctx.AbortWithStatusJSON(http.StatusForbidden, gin.H{"message": "invalid token scope"})
			return
		}

		email, ok := claims["sub"].(string)
		if ok {
			ctx.Set("email", email)
		}

		ctx.Next()
	}
}
