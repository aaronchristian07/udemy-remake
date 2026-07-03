package middleware

import (
	"fmt"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

func JWTMiddleware(secret string) gin.HandlerFunc {
	return func(ctx *gin.Context) {
		header := ctx.GetHeader("Authorization")
		fmt.Printf("Header: `%s`\n", header)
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
