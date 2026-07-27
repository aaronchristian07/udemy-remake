package handler

import (
	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/delivery/http/middleware"
	"github.com/gin-gonic/gin"
)

func RegisterRoutes(
	r *gin.Engine,
	courseHandler *CourseHandler,
	componentHandler *ComponentHandler,
	enrollmentHandler *EnrollmentHandler,
	moduleHandler *ModuleHandler,
	quizHandler *QuizHandler,
	documentHandler *DocumentHandler,
	videoHandler *VideoHandler,
) {
	jwtMW := middleware.JWTMiddleware(componentHandler.authClient)
	lecturerMW := middleware.RoleMiddleware("lecturer")
	userMW := middleware.RoleMiddleware("user")

	api := r.Group("/courses", jwtMW)
	{
		api.GET("/enrolled", jwtMW, userMW, enrollmentHandler.GetEnrolled)
		api.GET("/categories", courseHandler.GetCategories)
		api.POST("/categories", lecturerMW, courseHandler.CreateCategory)
		api.GET("/trending", courseHandler.GetTrending)
		api.GET("/search", courseHandler.Search)
		api.GET("/mine", lecturerMW, courseHandler.GetMine)

		comp := r.Group("/components/:id")
		{
			comp.PATCH("/components/:id/complete", componentHandler.Complete)
			comp.PUT("/components/:id/quiz", quizHandler.UpsertQuiz)
			comp.GET("/components/:id/quiz", quizHandler.GetQuiz)
			comp.POST("/components/:id/quiz/submit", quizHandler.SubmitQuiz)

			comp.POST("/components/:id/document", lecturerMW, documentHandler.Upload)
			comp.GET("/components/:id/document", documentHandler.Get)

			comp.POST("/components/:id/video", lecturerMW, videoHandler.Upload)
			comp.GET("/components/:id/status", lecturerMW, videoHandler.GetStatus)
		}

		video := r.Group("/video/:component_id")
		{
			video.GET("/master.m3u8", videoHandler.MasterPlaylist)
			video.GET("/:quality/playlist.m3u8", videoHandler.QualityPlaylist)
			video.GET("/:quality/:segment", videoHandler.Segment)
		}

		api.POST("/:id/modules/:module_id/components", lecturerMW, componentHandler.CreateShell)

		api.POST("/", lecturerMW, courseHandler.Create)
		api.PATCH("/:id/rating", componentHandler.UpsertRating)
		api.PATCH("/:id", lecturerMW, courseHandler.Update)
		api.GET("/:id", courseHandler.GetByID)
	}

	g := r.Group("/courses/:id/modules", jwtMW, lecturerMW)
	{
		g.POST("", moduleHandler.Create)
		g.PATCH("/reorder", moduleHandler.Reorder)
		g.PATCH("/:module_id", moduleHandler.Update)
	}

}
