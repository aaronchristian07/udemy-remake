package handler

import (
	"fmt"
	"net/http"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
	authpb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/auth"
	"github.com/gin-gonic/gin"
)

type ModuleHandler struct {
	moduleUsecase domain.ModuleUsecase
	authClient    authpb.AuthServiceClient
}

func NewModuleHandler(moduleUsecase domain.ModuleUsecase, authClient authpb.AuthServiceClient) *ModuleHandler {
	return &ModuleHandler{moduleUsecase: moduleUsecase, authClient: authClient}
}

func (h *ModuleHandler) Create(c *gin.Context) {
	courseID, err := parseID(c, "id")
	if err != nil {
		fmt.Printf("invalid course id: %s | %s", err, err.Error())
		c.JSON(http.StatusBadRequest, gin.H{"error": "module invalid course id"})
		return
	}

	var req domain.CreateModuleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	module := &domain.Module{
		CourseID:    courseID,
		Title:       req.Title,
		Description: req.Description,
	}

	if err := h.moduleUsecase.CreateModule(c.Request.Context(), module, mustUserID(c)); err != nil {
		if err.Error() == "forbidden" {
			c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"module_id": module.ID})
}

func (h *ModuleHandler) Update(c *gin.Context) {
	courseID, err := parseID(c, "id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid course_id"})
		return
	}
	moduleID, err := parseID(c, "id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid module_id"})
		return
	}

	var req domain.UpdateModuleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	existing, err := h.moduleUsecase.GetModuleByID(c.Request.Context(), moduleID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "module not found"})
		return
	}

	module := &domain.Module{
		CourseID:    courseID,
		Title:       existing.Title,
		Description: existing.Description,
	}
	module.ID = moduleID

	if req.Title != nil {
		module.Title = *req.Title
	}
	if req.Description != nil {
		module.Description = *req.Description
	}

	if err := h.moduleUsecase.UpdateModule(c.Request.Context(), module, mustUserID(c)); err != nil {
		if err.Error() == "forbidden" {
			c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{})
}

func (h *ModuleHandler) Reorder(c *gin.Context) {
	courseID, err := parseID(c, "id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid course_id"})
		return
	}

	var req domain.ReorderModulesRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	moduleIDs := make([]int64, len(req.ModuleIDs))
	for i, id := range req.ModuleIDs {
		moduleIDs[i] = int64(id)
	}

	if err := h.moduleUsecase.ReorderModules(c.Request.Context(), courseID, moduleIDs, mustUserID(c)); err != nil {
		if err.Error() == "forbidden" {
			c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{})
}
