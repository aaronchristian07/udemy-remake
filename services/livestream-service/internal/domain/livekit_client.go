package domain

import "context"

type LiveKitRoomClient interface {
	CreateRoom(ctx context.Context, name string, emptyTimeoutSecs uint32, departureTimeoutSecs uint32) error
	DeleteRoom(ctx context.Context, name string) error
	RemoveParticipant(ctx context.Context, room, identity string) error
}

type LiveKitTokenIssuer interface {
	LecturerToken(roomName string, userID int64, username string) (string, error)
	ViewerToken(roomName string, userID int64, username string) (string, error)
}
