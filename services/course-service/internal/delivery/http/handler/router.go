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

		api.PATCH("/components/:id/complete", componentHandler.Complete)
		api.PUT("/components/:id/quiz", quizHandler.UpsertQuiz)
		api.GET("/components/:id/quiz", quizHandler.GetQuiz)
		api.POST("/components/:id/quiz/submit", quizHandler.SubmitQuiz)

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
