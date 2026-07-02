package models

import "time"

type User struct {
	ID             int32  `gorm:"primaryKey;not null;autoIncrement"`
	Username       string `gorm:"unique;not null"`
	Email          string `gorm:"unique; not null"`
	Password       string `gorm:"not null"`
	Role           string `gorm:"not null"`
	DateOfBirth    string `gorm:"not null"`
	ProfilePicture *string
	IsVerified     bool      `gorm:"not null"`
	CreatedAt      time.Time `gorm:"not null"`
}

type OTP struct {
	ID        int32  `gorm:"primaryKey;not null;autoIncrement"`
	Type      string `gorm:"not null"`
	Code      string `gorm:"unique;index;not null"`
	Email     string `gorm:"not null"`
	CreatedAt time.Time
	ExpiredAt time.Time `gorm:"not null"`
}
