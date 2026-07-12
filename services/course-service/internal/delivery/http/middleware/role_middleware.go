package middleware

import (
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
)

// RoleMiddleware gates a route to the specified roles.
// Must run after JWTMiddleware, which is responsible for injecting "role" into context.
func RoleMiddleware(allowedRoles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		role := c.GetString("role")
		fmt.Printf("rolemiddleware. found role: %s\n", role)
		for _, r := range allowedRoles {
			if role == r {
				c.Next()
				return
			}
		}
		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "forbidden"})
	}
}
