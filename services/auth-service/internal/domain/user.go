package domain

import "time"

type User struct {
	ID             int64  `gorm:"primaryKey;not null;autoIncrement"`
	Username       string `gorm:"unique;not null"`
	Email          string `gorm:"unique;not null"`
	Password       *string
	GoogleID       *string `gorm:"unique"`
	Role           string  `gorm:"not null"`
	DateOfBirth    *string
	ProfilePicture *string
	Bio            *string
	IsVerified     bool      `gorm:"not null"`
	CreatedAt      time.Time `gorm:"not null"`
}
