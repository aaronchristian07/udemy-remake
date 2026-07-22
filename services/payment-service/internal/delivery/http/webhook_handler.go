package http

import (
	"crypto/sha512"
	"fmt"
	"net/http"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/usecase"
	"github.com/gin-gonic/gin"
)

type WebhookHandler struct {
	uc                usecase.WebhookUsecase
	midtransServerKey string
}

func NewWebhookHandler(uc usecase.WebhookUsecase, serverKey string) *WebhookHandler {
	return &WebhookHandler{uc: uc, midtransServerKey: serverKey}
}

func (h *WebhookHandler) HandleWebhook(c *gin.Context) {
	var payload domain.MidtransWebhookPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	if !h.verifySignature(payload) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid signature"})
		return
	}

	if payload.TransactionStatus == "settlement" || payload.TransactionStatus == "capture" {
		_ = h.uc.FulfillTransaction(c.Request.Context(), payload.OrderID)
	}

	c.Status(http.StatusOK)
}

func (h *WebhookHandler) verifySignature(p domain.MidtransWebhookPayload) bool {
	raw := p.OrderID + p.StatusCode + p.GrossAmount + h.midtransServerKey
	hash := sha512.Sum512([]byte(raw))
	expected := fmt.Sprintf("%x", hash)
	return expected == p.SignatureKey
}
