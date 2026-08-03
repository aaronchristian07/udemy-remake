package http

import (
	"errors"
	"io"
	"log"
	"net/http"
	"path/filepath"
	"strconv"

	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/domain"
	"github.com/gin-gonic/gin"
)

type LivestreamHandler struct {
	uc         domain.LivestreamUsecase
	authClient domain.AuthClient
}

func NewLivestreamHandler(uc domain.LivestreamUsecase, authClient domain.AuthClient) *LivestreamHandler {
	return &LivestreamHandler{uc: uc, authClient: authClient}
}

func (h *LivestreamHandler) StartLivestream(c *gin.Context) {
	lecturerID := mustUserID(c)

	var req domain.StartLivestreamRequest
	if err := c.ShouldBind(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var (
		file        io.Reader
		size        int64
		filename    string
		contentType string
	)

	fh, err := c.FormFile("thumbnail")
	if err != nil && !errors.Is(err, http.ErrMissingFile) {
		log.Printf("thumbnail file error: %s", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid thumbnail file"})
		return
	}
	if fh != nil {
		f, err := fh.Open()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "cannot open file"})
			return
		}
		defer f.Close()

		file = f
		size = fh.Size
		filename = filepath.Base(fh.Filename)
		contentType = fh.Header.Get("Content-Type")
		if contentType == "" {
			contentType = "application/octet-stream"
		}
	}

	resp, err := h.uc.StartLivestream(c.Request.Context(), lecturerID, req, file, size, filename, contentType)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, resp)
}

func (h *LivestreamHandler) ResumeLivestream(c *gin.Context) {
	lecturerID := mustUserID(c)

	resp, err := h.uc.ResumeLivestream(c.Request.Context(), lecturerID)
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "no active livestream"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}

func (h *LivestreamHandler) Browse(c *gin.Context) {
	query := c.Query("q")
	items, err := h.uc.Browse(c.Request.Context(), query)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": items})
}

func (h *LivestreamHandler) GetDetail(c *gin.Context) {
	id, err := parseID(c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}

	detail, err := h.uc.GetByID(c.Request.Context(), id)
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
			return
		}
		if errors.Is(err, domain.ErrAlreadyEnded) {
			c.JSON(http.StatusGone, gin.H{"error": "stream has ended"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, detail)
}

func (h *LivestreamHandler) GetToken(c *gin.Context) {
	id, err := parseID(c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}

	userID := mustUserID(c)
	resp, err := h.uc.IssueViewerToken(c.Request.Context(), id, userID)
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
			return
		}
		if errors.Is(err, domain.ErrAlreadyEnded) {
			c.JSON(http.StatusGone, gin.H{"error": "stream has ended"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}

func (h *LivestreamHandler) EndLivestream(c *gin.Context) {
	id, err := parseID(c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}

	requesterID := mustUserID(c)
	if err := h.uc.EndLivestream(c.Request.Context(), id, requesterID); err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
			return
		}
		if errors.Is(err, domain.ErrAlreadyEnded) {
			c.JSON(http.StatusGone, gin.H{"error": "stream has already ended"})
			return
		}
		if errors.Is(err, domain.ErrForbidden) {
			c.JSON(http.StatusForbidden, gin.H{"error": "not your stream"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "stream ended"})
}

func parseID(c *gin.Context) (int64, error) {
	return strconv.ParseInt(c.Param("id"), 10, 64)
}

func mustUserID(c *gin.Context) int64 {
	v, _ := c.Get("user_id")
	id, _ := v.(int64)
	return id
}
