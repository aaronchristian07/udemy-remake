package handler

import (
	"net/http"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
	authpb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/auth"
	"github.com/gin-gonic/gin"
)

type EnrollmentHandler struct {
	enrollmentUsecase domain.EnrollmentUsecase
	authClient        authpb.AuthServiceClient
}

func NewEnrollmentHandler(enrollmentUsecase domain.EnrollmentUsecase, authClient authpb.AuthServiceClient) *EnrollmentHandler {
	return &EnrollmentHandler{enrollmentUsecase: enrollmentUsecase, authClient: authClient}
}

func (h *EnrollmentHandler) GetEnrolled(c *gin.Context) {
	status := c.Query("status")
	if status != "" && status != "not_started" && status != "in_progress" && status != "completed" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "status must be not_started, in_progress, or completed"})
		return
	}

	courses, err := h.enrollmentUsecase.GetEnrolledCourses(c.Request.Context(), mustUserID(c), status)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, courses)
}

func (h *EnrollmentHandler) GetEnrolledByUserID(c *gin.Context) {
	userID, err := parseID(c, "user_id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid user id"})
		return
	}

	status := c.Query("status")
	if status != "" && status != "not_started" && status != "in_progress" && status != "completed" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "status must be not_started, in_progress, or completed"})
		return
	}

	courses, err := h.enrollmentUsecase.GetEnrolledCourses(c.Request.Context(), userID, status)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, courses)
}
