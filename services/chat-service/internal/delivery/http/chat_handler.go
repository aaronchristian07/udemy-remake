package http

import (
	"log"
	"net/http"
	"strconv"

	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/domain"
	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

type ChatHandler struct {
	usecase    domain.ChatUsecase
	authClient domain.AuthClient
	hub        *Hub
}

func NewChatHandler(uc domain.ChatUsecase, authClient domain.AuthClient, hub *Hub) *ChatHandler {
	return &ChatHandler{usecase: uc, authClient: authClient, hub: hub}
}

func (h *ChatHandler) HandleWS(c *gin.Context) {
	token := c.Query("token")
	if token == "" {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "missing token query param"})
		return
	}

	resp, err := h.authClient.ValidateToken(c.Request.Context(), token)
	if err != nil || !resp.Valid {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid or expired token"})
		return
	}

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		log.Printf("ws upgrade failed for user %d: %v", resp.UserId, err)
		return
	}

	h.hub.Register(resp.UserId, conn)
	defer h.hub.Unregister(resp.UserId, conn)

	for {
		_, raw, err := conn.ReadMessage()
		if err != nil {
			if !websocket.IsCloseError(err, websocket.CloseNormalClosure, websocket.CloseGoingAway) {
				log.Printf("ws read error for user %d: %v", resp.UserId, err)
			}
			break
		}
		if err := h.usecase.HandleMessage(c.Request.Context(), resp.UserId, raw); err != nil {
			_ = conn.WriteJSON(gin.H{"type": "error", "error": err.Error()})
		}
	}
}

func (h *ChatHandler) GetContacts(c *gin.Context) {
	userID := mustInt64(c, "user_id")
	role := c.GetString("role")

	convs, err := h.usecase.ListContacts(c.Request.Context(), userID, role)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to load contacts"})
		return
	}

	resp := make([]domain.ContactResponse, 0, len(convs))
	for _, conv := range convs {
		var counterpartID int64
		var counterpartUsername, counterpartProfilePic string
		var unreadCount int

		if role == "lecturer" {
			counterpartID = conv.UserID
			counterpartUsername = conv.UserUsername
			counterpartProfilePic = conv.UserProfilePicture
			unreadCount = conv.LecturerUnreadCount
		} else {
			counterpartID = conv.LecturerID
			counterpartUsername = conv.LecturerUsername
			counterpartProfilePic = conv.LecturerProfilePicture
			unreadCount = conv.UserUnreadCount
		}

		resp = append(resp, domain.ContactResponse{
			ConversationID:        conv.ID,
			CounterpartUserID:     counterpartID,
			CounterpartUsername:   counterpartUsername,
			CounterpartProfilePic: counterpartProfilePic,
			CourseID:              conv.CourseID,
			CourseTitle:           conv.CourseTitle,
			LastMessagePreview:    conv.LastMessagePreview,
			LastMessageAt:         conv.LastMessageAt,
			UnreadCount:           unreadCount,
		})
	}

	c.JSON(http.StatusOK, gin.H{"contacts": resp})
}

func (h *ChatHandler) StartConversation(c *gin.Context) {
	userID := mustInt64(c, "user_id")

	var req domain.StartConversationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	conv, err := h.usecase.StartConversation(c.Request.Context(), userID, req.LecturerID, req.CourseID)
	if err != nil {
		switch err {
		case domain.ErrNotEnrolled:
			c.JSON(http.StatusForbidden, gin.H{"error": "you are not enrolled in this course"})
		default:
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to start conversation"})
		}
		return
	}

	c.JSON(http.StatusOK, gin.H{"conversation": conv})
}

func (h *ChatHandler) GetMessages(c *gin.Context) {
	userID := mustInt64(c, "user_id")

	convID, err := strconv.ParseInt(c.Query("conversation_id"), 10, 64)
	if err != nil || convID == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid conversation_id"})
		return
	}

	before, _ := strconv.ParseInt(c.Query("before"), 10, 64)
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))

	msgs, hasMore, nextCursor, err := h.usecase.GetMessages(c.Request.Context(), convID, userID, before, limit)
	if err != nil {
		switch err {
		case domain.ErrForbidden:
			c.JSON(http.StatusForbidden, gin.H{"error": "you are not a party to this conversation"})
		case domain.ErrNotFound:
			c.JSON(http.StatusNotFound, gin.H{"error": "conversation not found"})
		default:
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to load messages"})
		}
		return
	}

	items := make([]domain.MessageItem, len(msgs))
	for i, m := range msgs {
		items[len(msgs)-1-i] = domain.MessageItem{
			ID:        m.ID,
			SenderID:  m.SenderID,
			Body:      m.Body,
			CreatedAt: m.CreatedAt,
		}
	}

	c.JSON(http.StatusOK, domain.MessageListResponse{
		Messages:   items,
		HasMore:    hasMore,
		NextCursor: nextCursor,
	})
}

func (h *ChatHandler) MarkRead(c *gin.Context) {
	callerID := mustInt64(c, "user_id")
	convID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || convID == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid conversation id"})
		return
	}
	if err := h.usecase.MarkRead(c.Request.Context(), convID, callerID); err != nil {
		switch err {
		case domain.ErrForbidden:
			c.JSON(http.StatusForbidden, gin.H{"error": "you are not a party to this conversation"})
		case domain.ErrNotFound:
			c.JSON(http.StatusNotFound, gin.H{"error": "conversation not found"})
		default:
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to mark as read"})
		}
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func mustInt64(c *gin.Context, key string) int64 {
	v, _ := c.Get(key)
	if id, ok := v.(int64); ok {
		return id
	}
	return 0
}
