package handler

import (
	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/delivery/http/middleware"
	"github.com/gin-gonic/gin"
)

func RegisterRoutes(r *gin.Engine, courseHandler *CourseHandler, componentHandler *ComponentHandler, enrollmentHandler *EnrollmentHandler, moduleHandler *ModuleHandler) {
	jwtMW := middleware.JWTMiddleware(componentHandler.authClient)
	lecturerMW := middleware.RoleMiddleware("lecturer")
	userMW := middleware.RoleMiddleware("user")

	api := r.Group("/courses", jwtMW)
	{
		api.POST("/:course_id/modules/:module_id/components", lecturerMW, componentHandler.CreateShell)

		api.PATCH("/components/:id/complete", componentHandler.Complete)
		api.PATCH("/:id/rating", componentHandler.UpsertRating)

		api.GET("/categories", courseHandler.GetCategories)

		api.GET("/trending", jwtMW, courseHandler.GetTrending)
		api.GET("/search", jwtMW, courseHandler.Search)

		r.GET("/enrolled", jwtMW, userMW, enrollmentHandler.GetEnrolled)
		api.GET("/mine", jwtMW, lecturerMW, courseHandler.GetMine)
		api.GET("/:id", jwtMW, courseHandler.GetByID)

		api.POST("", jwtMW, lecturerMW, courseHandler.Create)
		api.PATCH("/:id", jwtMW, lecturerMW, courseHandler.Update)
		api.POST("/categories", jwtMW, lecturerMW, courseHandler.CreateCategory)
	}

	g := r.Group("/courses/:course_id/modules", jwtMW, lecturerMW)
	{
		g.POST("", moduleHandler.Create)
		g.PATCH("/reorder", moduleHandler.Reorder)
		g.PATCH("/:module_id", moduleHandler.Update)
	}
}
