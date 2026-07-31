package handler

import (
	"fmt"
	"net/http"
	"path/filepath"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
	authpb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/auth"
	"github.com/gin-gonic/gin"
)

type DocumentHandler struct {
	documentUsecase domain.DocumentUsecase
	authClient      authpb.AuthServiceClient
}

func NewDocumentHandler(documentUsecase domain.DocumentUsecase, authClient authpb.AuthServiceClient) *DocumentHandler {
	return &DocumentHandler{documentUsecase: documentUsecase, authClient: authClient}
}

func (h *DocumentHandler) Upload(c *gin.Context) {
	componentID, err := parseID(c, "id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid component id"})
		return
	}
	courseID, err := parseQueryID(c, "course_id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "course_id required"})
		return
	}
	moduleID, err := parseQueryID(c, "module_id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "module_id required"})
		return
	}

	fh, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "file field required"})
		return
	}

	file, err := fh.Open()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "cannot open file"})
		return
	}
	defer file.Close()

	filename := filepath.Base(fh.Filename)
	contentType := fh.Header.Get("Content-Type")
	if contentType == "" {
		contentType = "application/octet-stream"
	}

	key, err := h.documentUsecase.UploadDocument(
		c.Request.Context(),
		componentID, courseID, moduleID,
		mustUserID(c),
		filename, file, fh.Size, contentType,
	)
	if err != nil {
		if err.Error() == "forbidden" {
			c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"key": key})
}

func (h *DocumentHandler) Get(c *gin.Context) {
	componentID, err := parseID(c, "id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid component id"})
		return
	}
	courseID, err := parseQueryID(c, "course_id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "course_id required"})
		return
	}
	moduleID, err := parseQueryID(c, "module_id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "module_id required"})
		return
	}

	body, size, contentType, filename, err := h.documentUsecase.DownloadDocument(
		c.Request.Context(),
		componentID, courseID, moduleID,
		mustUserID(c), c.GetString("role"),
	)
	if err != nil {
		if err.Error() == "forbidden" {
			c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer body.Close()

	c.Header("Content-Disposition", fmt.Sprintf(`inline; filename="%s"`, filename))
	c.Header("Cache-Control", "private, max-age=900") // 15 min
	c.DataFromReader(http.StatusOK, size, contentType, body, nil)
}
