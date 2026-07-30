package livekit

import (
	"net/http"

	"github.com/livekit/protocol/auth"
	"github.com/livekit/protocol/livekit"
	"github.com/livekit/protocol/webhook"
)

type WebhookReceiver struct {
	provider *auth.SimpleKeyProvider
}

func NewWebhookReceiver(apiKey, apiSecret string) *WebhookReceiver {
	return &WebhookReceiver{
		provider: auth.NewSimpleKeyProvider(apiKey, apiSecret),
	}
}

func (r *WebhookReceiver) Receive(req *http.Request) (*livekit.WebhookEvent, error) {
	return webhook.ReceiveWebhookEvent(req, r.provider)
}
