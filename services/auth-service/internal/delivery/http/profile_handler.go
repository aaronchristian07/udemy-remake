package http

import (
	"net/http"
	"path/filepath"
	"strconv"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/config"
	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"
	"github.com/gin-gonic/gin"
)

type ProfileHandler struct {
	userRepo          domain.UserRepository
	storageRepository domain.StorageRepository
	cfg               config.Config
}

func NewProfileHandler(userRepo domain.UserRepository, storageRepository domain.StorageRepository, cfg config.Config) *ProfileHandler {
	return &ProfileHandler{
		userRepo:          userRepo,
		storageRepository: storageRepository,
		cfg:               cfg,
	}
}

func (h *ProfileHandler) UploadProfilePicture(c *gin.Context) {
	userIDStr := c.GetString("user_id")
	if userIDStr == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "user_id not found in context"})
		return
	}

	userID, err := strconv.ParseInt(userIDStr, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": "invalid user_id"})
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

	key := domain.ProfilePictureKey(userID, filename)
	err = h.storageRepository.Upload(c.Request.Context(), key, file, fh.Size, contentType)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"filename": filename, "key": key})
}
