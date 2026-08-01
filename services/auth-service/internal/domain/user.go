package domain

import "time"

type User struct {
	ID             int64  `gorm:"primaryKey;not null;autoIncrement"`
	Username       string `gorm:"unique;not null"`
	Email          string `gorm:"unique;not null"`
	Password       string `gorm:"not null"`
	Role           string `gorm:"not null"`
	DateOfBirth    string `gorm:"not null"`
	ProfilePicture *string
	Bio            *string
	IsVerified     bool      `gorm:"not null"`
	CreatedAt      time.Time `gorm:"not null"`
}
