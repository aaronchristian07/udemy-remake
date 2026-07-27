package http

import (
	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/delivery/http/middleware"
	"github.com/gin-gonic/gin"
)

func RegisterRoutes(r *gin.Engine, h *ChatHandler) {
	jwtMW := middleware.JWTMiddleware(h.authClient)

	api := r.Group("/chat", jwtMW)
	{
		api.GET("/contacts", h.GetContacts)
		api.POST("/conversations", middleware.RoleMiddleware("user"), h.StartConversation)
		api.GET("/messages", h.GetMessages)
		api.PATCH("/conversations/:id/read", h.MarkRead)
	}

	r.GET("/ws/chat", h.HandleWS)
}
