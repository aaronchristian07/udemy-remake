package handler

import (
	"fmt"
	"net/http"
	"strconv"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
	authpb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/auth"
	"github.com/gin-gonic/gin"
)

type CourseHandler struct {
	courseUsecase domain.CourseUsecase
	authClient    authpb.AuthServiceClient
}

func NewCourseHandler(courseUsecase domain.CourseUsecase, authClient authpb.AuthServiceClient) *CourseHandler {
	return &CourseHandler{courseUsecase: courseUsecase, authClient: authClient}
}

func (h *CourseHandler) Create(c *gin.Context) {
	var req domain.CreateCourseRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	lecturerID := mustUserID(c)
	fmt.Printf("handler receive lecturer id: %d\n", lecturerID)
	course := &domain.Course{
		LecturerID:   lecturerID,
		Title:        req.Title,
		Description:  req.Description,
		Price:        req.Price,
		CategoryID:   int64(req.CategoryID),
		Level:        req.Level,
		ThumbnailURL: req.ThumbnailURL,
		Status:       req.Status,
	}

	if err := h.courseUsecase.Create(c.Request.Context(), course); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"course_id": course.ID})
}

func (h *CourseHandler) Update(c *gin.Context) {
	courseID, err := parseID(c, "id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid course id"})
		return
	}

	var req domain.UpdateCourseRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	lecturerID := mustUserID(c)

	existing, err := h.courseUsecase.GetByID(c.Request.Context(), courseID, lecturerID, "lecturer")
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "course not found"})
		return
	}

	course := &domain.Course{
		LecturerID:   existing.LecturerID,
		Title:        existing.Title,
		Description:  existing.Description,
		Price:        existing.Price,
		CategoryID:   int64(existing.Category.ID),
		Level:        existing.Level,
		ThumbnailURL: existing.ThumbnailURL,
		Status:       existing.Status,
	}
	course.ID = courseID

	if req.Title != nil {
		course.Title = *req.Title
	}
	if req.Description != nil {
		course.Description = *req.Description
	}
	if req.Price != nil {
		course.Price = *req.Price
	}
	if req.CategoryID != nil {
		course.CategoryID = int64(*req.CategoryID)
	}
	if req.Level != nil {
		course.Level = *req.Level
	}
	if req.ThumbnailURL != nil {
		course.ThumbnailURL = *req.ThumbnailURL
	}
	if req.Status != nil {
		course.Status = *req.Status
	}

	if err := h.courseUsecase.Update(c.Request.Context(), course, lecturerID); err != nil {
		if err.Error() == "forbidden" {
			c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{})
}

func (h *CourseHandler) GetByID(c *gin.Context) {
	courseID, err := parseID(c, "id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid course id"})
		return
	}
	userID := mustUserID(c)
	role := c.GetString("role")

	resp, err := h.courseUsecase.GetByID(c.Request.Context(), courseID, userID, role)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}

func (h *CourseHandler) GetMine(c *gin.Context) {
	courses, err := h.courseUsecase.GetMine(c.Request.Context(), mustUserID(c), c.Query("status"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, courses)
}

func (h *CourseHandler) GetByLecturerID(c *gin.Context) {
	lecturerID, err := parseID(c, "lecturer_id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid lecturer id"})
		return
	}
	courses, err := h.courseUsecase.GetByLecturerID(c.Request.Context(), lecturerID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	responses := make([]map[string]interface{}, len(courses))
	for i, course := range courses {
		categoryName := course.Category.Name
		responses[i] = map[string]interface{}{
			"id":                       course.ID,
			"lecturer_id":              course.LecturerID,
			"lecturer_username":        course.LecturerUsername,
			"lecturer_profile_picture": course.LecturerProfilePicture,
			"title":                    course.Title,
			"description":              course.Description,
			"price":                    course.Price,
			"category":                 map[string]interface{}{"id": course.CategoryID, "name": categoryName},
			"level":                    course.Level,
			"thumbnail_url":            course.ThumbnailURL,
			"status":                   course.Status,
			"rating":                   course.Rating,
			"enrollment_count":         course.EnrollmentCount,
			"module_count":             0,
			"created_at":               course.CreatedAt,
			"updated_at":               course.UpdatedAt,
		}
	}

	c.JSON(http.StatusOK, responses)
}

func (h *CourseHandler) GetTrending(c *gin.Context) {
	courses, err := h.courseUsecase.GetTrending(c.Request.Context(), c.Query("category"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, courses)
}

func (h *CourseHandler) Search(c *gin.Context) {
	q := c.Query("q")
	if q == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "q is required"})
		return
	}
	courses, err := h.courseUsecase.Search(c.Request.Context(), q)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, courses)
}

func (h *CourseHandler) GetCategories(c *gin.Context) {
	cats, err := h.courseUsecase.GetCategories(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, cats)
}

func (h *CourseHandler) CreateCategory(c *gin.Context) {
	var req domain.CreateCategoryRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	cat, err := h.courseUsecase.CreateCategory(c.Request.Context(), req.Name)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, domain.CategoryResponse{ID: cat.ID, Name: cat.Name})
}

func mustUserID(c *gin.Context) int64 {
	raw, _ := c.Get("user_id")
	switch v := raw.(type) {
	case int64:
		return v
	case string:
		id, _ := strconv.ParseInt(v, 10, 64)
		return id
	}
	return 0
}

func parseID(c *gin.Context, param string) (int64, error) {
	return strconv.ParseInt(c.Param(param), 10, 64)
}
