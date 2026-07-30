package http

import (
	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/delivery/http/middleware"
	"github.com/gin-gonic/gin"
)

func RegisterRoutes(
	r *gin.Engine,
	livestreamHandler *LivestreamHandler,
	webhookHandler *WebhookHandler,
) {
	jwtMW := middleware.JWTMiddleware(livestreamHandler.authClient)
	lecturerMW := middleware.RoleMiddleware("lecturer")

	api := r.Group("/livestreams")
	{
		authenticated := api.Group("", jwtMW)
		{
			authenticated.GET("", livestreamHandler.Browse)
			authenticated.GET("/:id", livestreamHandler.GetDetail)
			authenticated.GET("/:id/token", livestreamHandler.GetToken)
		}

		lecturerOnly := api.Group("", jwtMW, lecturerMW)
		{
			lecturerOnly.POST("", livestreamHandler.StartLivestream)
			lecturerOnly.PATCH("/:id/end", livestreamHandler.EndLivestream)
		}

		api.POST("/webhook", webhookHandler.HandleLiveKitWebhook)
	}
}
