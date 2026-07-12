package middleware

import (
	"fmt"
	"net/http"
	"strings"

	authpb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/auth"
	"github.com/gin-gonic/gin"
)

func JWTMiddleware(authClient authpb.AuthServiceClient) gin.HandlerFunc {
	return func(c *gin.Context) {
		header := c.GetHeader("Authorization")
		if !strings.HasPrefix(header, "Bearer ") {
			fmt.Println("unauthorized. no bearer header")
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
			return
		}

		tokenStr := strings.TrimPrefix(header, "Bearer ")
		resp, err := authClient.ValidateToken(c.Request.Context(), &authpb.ValidateTokenRequest{
			AccessToken: tokenStr,
		})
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

		fmt.Println("authorized. valid token")
		c.Set("user_id", resp.UserId)
		fmt.Printf("middleware set user id to: %d\n", resp.UserId)
		c.Set("role", resp.Role)
		c.Next()
	}
}
