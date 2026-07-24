package http

import (
	"log"
	"sync"

	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/domain"
	"github.com/gorilla/websocket"
)

type Hub struct {
	mu    sync.RWMutex
	conns map[int64]*websocket.Conn
}

func NewHub() *Hub {
	return &Hub{conns: make(map[int64]*websocket.Conn)}
}

func (h *Hub) Register(userID int64, conn *websocket.Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if old, ok := h.conns[userID]; ok {
		old.Close()
	}
	h.conns[userID] = conn
}

func (h *Hub) Unregister(userID int64, conn *websocket.Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if current, ok := h.conns[userID]; ok && current == conn {
		delete(h.conns, userID)
	}
}

func (h *Hub) SendTo(userID int64, msg *domain.Message) {
	h.mu.RLock()
	conn, ok := h.conns[userID]
	h.mu.RUnlock()
	if !ok {
		return
	}

	out := domain.OutboundMessage{
		Type:           "message",
		ConversationID: msg.ConversationID,
		ID:             msg.ID,
		SenderID:       msg.SenderID,
		Body:           msg.Body,
		CreatedAt:      msg.CreatedAt,
	}
	if err := conn.WriteJSON(out); err != nil {
		log.Printf("hub: WriteJSON to user %d failed: %v — removing stale connection", userID, err)
		h.mu.Lock()
		if h.conns[userID] == conn {
			delete(h.conns, userID)
		}
		h.mu.Unlock()
		conn.Close()
	}
}
