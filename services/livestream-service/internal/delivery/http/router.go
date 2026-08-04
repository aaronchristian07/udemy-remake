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

	public := r.Group("/livestreams")
	{
		public.POST("/webhook", webhookHandler.HandleLiveKitWebhook)
	}

	api := r.Group("/livestreams", jwtMW)
	{
		api.GET("/", livestreamHandler.Browse)
		api.GET("/:id", livestreamHandler.GetDetail)
		api.GET("/:id/token", livestreamHandler.GetToken)

		lecturerOnly := api.Group("/", lecturerMW)
		{
			lecturerOnly.POST("/", livestreamHandler.StartLivestream)
			lecturerOnly.POST("/resume", livestreamHandler.ResumeLivestream)
			lecturerOnly.PATCH("/:id/end", livestreamHandler.EndLivestream)
		}
	}
}
