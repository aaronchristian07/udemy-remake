package domain

import "errors"

var (
	ErrNotFound         = errors.New("livestream not found")
	ErrAlreadyEnded     = errors.New("livestream has already ended")
	ErrForbidden        = errors.New("not the owner of this livestream")
	ErrWebhookSignature = errors.New("invalid webhook signature")
)
