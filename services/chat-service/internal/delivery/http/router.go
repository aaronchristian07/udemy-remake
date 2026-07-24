package http

import (
	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/delivery/http/middleware"
	"github.com/gin-gonic/gin"
)

func (h *ChatHandler) RegisterRoutes(r *gin.Engine) {
	jwtMW := middleware.JWTMiddleware(h.authClient)

	api := r.Group("/chat", jwtMW)
	{
		api.GET("/contacts", h.GetContacts)
		api.POST("/conversations", middleware.RoleMiddleware("user"), h.StartConversation)
		api.GET("/messages", h.GetMessages)
	}

	r.GET("/ws/chat", h.HandleWS)
}
