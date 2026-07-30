package middleware

import (
	"errors"
	"fmt"
	"net/http"
	"strings"

	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/domain"
	"github.com/gin-gonic/gin"
)

func JWTMiddleware(authClient domain.AuthClient) gin.HandlerFunc {
	return func(c *gin.Context) {
		header := c.GetHeader("Authorization")
		if !strings.HasPrefix(header, "Bearer ") {
			fmt.Println("unauthorized. no bearer header")
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
			return
		}

		tokenStr := strings.TrimPrefix(header, "Bearer ")
		resp, err := authClient.ValidateToken(c.Request.Context(), tokenStr)
		if err != nil {
			fmt.Printf("unauthorized. error on token validation: %s | %s\n", err, err.Error())
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
			return
		}
		if !resp.Valid {
			fmt.Println("unauthorized. invalid token")
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
			return
		}

		c.Set("user_id", resp.UserId)
		c.Set("role", resp.Role)
		c.Set("jti", resp.Jti)
		c.Next()
	}
}

func GetUserID(c *gin.Context) (int64, error) {
	userIDAny, exists := c.Get("user_id")
	if !exists {
		return 0, errors.New("user_id missing from context")
	}
	userID, ok := userIDAny.(int64)
	if !ok {
		return 0, errors.New("user_id in context is not a valid int64")
	}
	return userID, nil
}
