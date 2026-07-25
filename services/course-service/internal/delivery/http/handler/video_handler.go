package handler

import (
	"net/http"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
	authpb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/auth"
	"github.com/gin-gonic/gin"
)

type VideoHandler struct {
	videoUsecase domain.VideoUsecase
	authClient   authpb.AuthServiceClient
}

func NewVideoHandler(videoUsecase domain.VideoUsecase, authClient authpb.AuthServiceClient) *VideoHandler {
	return &VideoHandler{videoUsecase: videoUsecase, authClient: authClient}
}

func (h *VideoHandler) Upload(c *gin.Context) {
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

	fh, err := c.FormFile("video")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "video field required"})
		return
	}

	file, err := fh.Open()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "cannot open file"})
		return
	}
	defer file.Close()

	uploadID, err := h.videoUsecase.InitiateUpload(
		c.Request.Context(),
		componentID, courseID, mustUserID(c),
		file, fh.Size,
	)
	if err != nil {
		if err.Error() == "forbidden" {
			c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusAccepted, gin.H{"upload_id": uploadID})
}

func (h *VideoHandler) GetStatus(c *gin.Context) {
	componentID, err := parseID(c, "id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid component id"})
		return
	}

	status, err := h.videoUsecase.GetComponentStatus(c.Request.Context(), componentID, mustUserID(c))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": status})
}

func (h *VideoHandler) MasterPlaylist(c *gin.Context) {
	componentID, err := parseID(c, "component_id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid component id"})
		return
	}

	manifest, err := h.videoUsecase.GetMasterPlaylist(
		c.Request.Context(), componentID, mustUserID(c), c.GetString("role"),
	)
	if err != nil {
		if err.Error() == "forbidden" {
			c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.Data(http.StatusOK, "application/vnd.apple.mpegurl", []byte(manifest))
}

func (h *VideoHandler) QualityPlaylist(c *gin.Context) {
	componentID, err := parseID(c, "component_id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid component id"})
		return
	}
	quality := c.Param("quality")

	url, err := h.videoUsecase.GetSignedPlaylistURL(
		c.Request.Context(), componentID, mustUserID(c), c.GetString("role"), quality,
	)
	if err != nil {
		if err.Error() == "forbidden" {
			c.AbortWithStatus(http.StatusForbidden)
			return
		}
		c.AbortWithStatus(http.StatusInternalServerError)
		return
	}

	c.Redirect(http.StatusFound, url)
}

func (h *VideoHandler) Segment(c *gin.Context) {
	componentID, err := parseID(c, "component_id")
	if err != nil {
		c.AbortWithStatus(http.StatusBadRequest)
		return
	}
	quality := c.Param("quality")
	segment := c.Param("segment")

	url, err := h.videoUsecase.GetSignedSegmentURL(
		c.Request.Context(), componentID, mustUserID(c), c.GetString("role"), quality, segment,
	)
	if err != nil {
		if err.Error() == "forbidden" {
			c.AbortWithStatus(http.StatusForbidden)
			return
		}
		c.AbortWithStatus(http.StatusInternalServerError)
		return
	}

	c.Redirect(http.StatusFound, url)
}
