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
		api.GET("/enrolled/user/:user_id", enrollmentHandler.GetEnrolledByUserID)
		api.GET("/categories", courseHandler.GetCategories)
		api.POST("/categories", lecturerMW, courseHandler.CreateCategory)
		api.GET("/trending", courseHandler.GetTrending)
		api.GET("/search", courseHandler.Search)
		api.GET("/mine", lecturerMW, courseHandler.GetMine)
		api.GET("/lecturer/:lecturer_id", courseHandler.GetByLecturerID)

		comp := api.Group("/components/:id")
		{
			comp.PATCH("/complete", componentHandler.Complete)
			comp.PUT("/quiz", quizHandler.UpsertQuiz)
			comp.GET("/quiz", quizHandler.GetQuiz)
			comp.POST("/quiz/submit", quizHandler.SubmitQuiz)

			comp.POST("/document", lecturerMW, documentHandler.Upload)
			comp.GET("/document", documentHandler.Get)

			comp.POST("/video", lecturerMW, videoHandler.Upload)
			comp.GET("/status", lecturerMW, videoHandler.GetStatus)
		}

		video := api.Group("/video/:component_id")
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
