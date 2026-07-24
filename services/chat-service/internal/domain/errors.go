package domain

import "errors"

var (
	ErrNotFound    = errors.New("record not found")
	ErrNotEnrolled = errors.New("not enrolled")
	ErrForbidden   = errors.New("forbidden")
)
