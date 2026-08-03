package http

import (
	"log"
	"net/http"
	"strconv"
	"strings"

	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/domain"
	lkrepo "github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/repository/livekit"
	"github.com/gin-gonic/gin"
)

type WebhookHandler struct {
	uc              domain.LivestreamUsecase
	viewerRepo      domain.ViewerCountRepository
	webhookReceiver *lkrepo.WebhookReceiver
}

func NewWebhookHandler(
	uc domain.LivestreamUsecase,
	viewerRepo domain.ViewerCountRepository,
	webhookReceiver *lkrepo.WebhookReceiver,
) *WebhookHandler {
	return &WebhookHandler{
		uc:              uc,
		viewerRepo:      viewerRepo,
		webhookReceiver: webhookReceiver,
	}
}

func (h *WebhookHandler) HandleLiveKitWebhook(c *gin.Context) {
	event, err := h.webhookReceiver.Receive(c.Request)
	if err != nil {
		log.Printf("livestream-service: webhook signature verification failed: %v", err)
		c.AbortWithStatus(http.StatusUnauthorized)
		return
	}

	streamID := parseStreamIDFromRoomName(event.Room.GetName())
	if streamID <= 0 {
		c.Status(http.StatusOK)
		return
	}

	participantIdentity := ""
	if event.Participant != nil {
		participantIdentity = event.Participant.Identity
	}
	isViewer := strings.HasPrefix(participantIdentity, "viewer:")

	ctx := c.Request.Context()

	switch event.Event {
	case "participant_joined":
		if isViewer {
			if err := h.viewerRepo.Join(ctx, streamID); err != nil {
				log.Printf("livestream-service: viewer join error (stream %d): %v", streamID, err)
			}
		}

	case "participant_left":
		if isViewer {
			if err := h.viewerRepo.Leave(ctx, streamID); err != nil {
				log.Printf("livestream-service: viewer leave error (stream %d): %v", streamID, err)
			}
		}

	case "room_finished":
		if err := h.uc.EnsureEnded(ctx, streamID); err != nil {
			log.Printf("livestream-service: ensure ended error (stream %d): %v", streamID, err)
		}
	}

	c.Status(http.StatusOK)
}

func parseStreamIDFromRoomName(roomName string) int64 {
	const prefix = "livestream-"
	if !strings.HasPrefix(roomName, prefix) {
		return 0
	}
	id, err := strconv.ParseInt(strings.TrimPrefix(roomName, prefix), 10, 64)
	if err != nil {
		return 0
	}
	return id
}
