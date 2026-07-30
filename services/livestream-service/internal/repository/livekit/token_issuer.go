package livekit

import (
	"fmt"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/domain"
	"github.com/livekit/protocol/auth"
)

type tokenIssuer struct {
	apiKey    string
	apiSecret string
}

func NewTokenIssuer(apiKey, apiSecret string) domain.LiveKitTokenIssuer {
	return &tokenIssuer{apiKey: apiKey, apiSecret: apiSecret}
}

func (t *tokenIssuer) LecturerToken(roomName string, userID int64, username string) (string, error) {
	canPublish := true
	canSubscribe := true
	canPublishData := true

	at := auth.NewAccessToken(t.apiKey, t.apiSecret).
		SetIdentity(fmt.Sprintf("lecturer:%d", userID)).
		SetName(username).
		SetVideoGrant(&auth.VideoGrant{
			RoomJoin:       true,
			Room:           roomName,
			CanPublish:     &canPublish,
			CanSubscribe:   &canSubscribe,
			CanPublishData: &canPublishData,
		}).
		SetValidFor(6 * time.Hour)

	return at.ToJWT()
}

func (t *tokenIssuer) ViewerToken(roomName string, userID int64, username string) (string, error) {
	canPublish := false
	canSubscribe := true
	canPublishData := true

	at := auth.NewAccessToken(t.apiKey, t.apiSecret).
		SetIdentity(fmt.Sprintf("viewer:%d", userID)).
		SetName(username).
		SetVideoGrant(&auth.VideoGrant{
			RoomJoin:       true,
			Room:           roomName,
			CanPublish:     &canPublish,
			CanSubscribe:   &canSubscribe,
			CanPublishData: &canPublishData,
		}).
		SetValidFor(6 * time.Hour)

	return at.ToJWT()
}

func boolPtr(b bool) *bool { return &b }
