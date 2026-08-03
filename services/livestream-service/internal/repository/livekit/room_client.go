package livekit

import (
	"context"
	"fmt"

	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/domain"
	"github.com/livekit/protocol/livekit"
	lksdk "github.com/livekit/server-sdk-go/v2"
)

type roomClient struct {
	svc *lksdk.RoomServiceClient
}

func NewRoomClient(url, apiKey, apiSecret string) domain.LiveKitRoomClient {
	return &roomClient{
		svc: lksdk.NewRoomServiceClient(url, apiKey, apiSecret),
	}
}

func (c *roomClient) CreateRoom(ctx context.Context, name string, emptyTimeoutSecs uint32, departureTimeoutSecs uint32) error {
	_, err := c.svc.CreateRoom(ctx, &livekit.CreateRoomRequest{
		Name:             name,
		EmptyTimeout:     emptyTimeoutSecs,
		DepartureTimeout: departureTimeoutSecs,
	})
	if err != nil {
		return fmt.Errorf("livekit CreateRoom(%s): %w", name, err)
	}
	return nil
}

func (c *roomClient) DeleteRoom(ctx context.Context, name string) error {
	_, err := c.svc.DeleteRoom(ctx, &livekit.DeleteRoomRequest{Room: name})
	if err != nil {
		return fmt.Errorf("livekit DeleteRoom(%s): %w", name, err)
	}
	return nil
}

func (c *roomClient) RemoveParticipant(ctx context.Context, room, identity string) error {
	_, err := c.svc.RemoveParticipant(ctx, &livekit.RoomParticipantIdentity{
		Room:     room,
		Identity: identity,
	})
	if err != nil {
		return fmt.Errorf("livekit RemoveParticipant(%s/%s): %w", room, identity, err)
	}
	return nil
}
