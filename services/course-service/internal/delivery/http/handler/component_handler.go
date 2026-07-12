package handler

import (
	"net/http"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
	authpb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/auth"
	"github.com/gin-gonic/gin"
)

type ComponentHandler struct {
	componentUsecase domain.ComponentUsecase
	enrollRepo       domain.EnrollmentRepository
	authClient       authpb.AuthServiceClient
}

func NewComponentHandler(
	componentUsecase domain.ComponentUsecase,
	enrollRepo domain.EnrollmentRepository,
	authClient authpb.AuthServiceClient,
) *ComponentHandler {
	return &ComponentHandler{
		componentUsecase: componentUsecase,
		enrollRepo:       enrollRepo,
		authClient:       authClient,
	}
}

// POST /api/courses/:course_id/modules/:module_id/components
func (h *ComponentHandler) CreateShell(c *gin.Context) {
	courseID, err := parseID(c, "course_id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid course_id"})
		return
	}
	moduleID, err := parseID(c, "module_id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid module_id"})
		return
	}

	var req domain.CreateComponentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	component := &domain.Component{
		ModuleID: moduleID,
		Type:     req.Type,
		Title:    req.Title,
	}

	if err := h.componentUsecase.CreateShell(c.Request.Context(), component, courseID, mustUserID(c)); err != nil {
		if err.Error() == "forbidden" {
			c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"component_id": component.ID})
}

// PATCH /api/courses/components/:id/complete
// Enrollment check is done here (not usecase) because it is a pure authorization gate
// that requires no business logic — fail fast before any write.
// Lecturers bypass the enrollment check: they have read access to all courses
// (case spec: "Lecturers can access other lecturers course without any price").
func (h *ComponentHandler) Complete(c *gin.Context) {
	componentID, err := parseID(c, "id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid component id"})
		return
	}

	userID := mustUserID(c)
	role := c.GetString("role")

	if role == "user" {
		enrolled, err := h.enrollRepo.IsEnrolledByComponent(c.Request.Context(), userID, componentID)
		if err != nil || !enrolled {
			c.JSON(http.StatusForbidden, gin.H{"error": "not enrolled"})
			return
		}
	}

	if err := h.componentUsecase.MarkComplete(c.Request.Context(), componentID, userID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{})
}

// PATCH /api/courses/:id/rating
// Purchaser-or-lecturer. Same bypass logic as Complete.
func (h *ComponentHandler) UpsertRating(c *gin.Context) {
	courseID, err := parseID(c, "id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid course id"})
		return
	}

	var req domain.RateCourseRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID := mustUserID(c)
	role := c.GetString("role")

	if role == "user" {
		enrolled, err := h.enrollRepo.IsEnrolled(c.Request.Context(), userID, courseID)
		if err != nil || !enrolled {
			c.JSON(http.StatusForbidden, gin.H{"error": "not enrolled"})
			return
		}
	}

	if err := h.componentUsecase.UpsertRating(c.Request.Context(), courseID, userID, req.Stars); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{})
}
