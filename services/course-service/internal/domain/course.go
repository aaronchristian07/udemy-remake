package domain

import (
	"time"
)

type CourseLevel string

const (
	CourseLevelBeginner     CourseLevel = "beginner"
	CourseLevelIntermediate CourseLevel = "intermediate"
	CourseLevelAdvanced     CourseLevel = "advanced"
)

type CourseStatus string

const (
	CourseStatusDraft     CourseStatus = "draft"
	CourseStatusPublished CourseStatus = "published"
)

type Course struct {
	Base
	LecturerID             int64        `gorm:"not null;index"`
	LecturerUsername       string       `gorm:"type:varchar(100);not null"`
	LecturerProfilePicture string       `gorm:"type:varchar(500);default:''"`
	Title                  string       `gorm:"type:varchar(200);not null"`
	Description            string       `gorm:"type:text;not null"`
	Price                  int64        `gorm:"not null;default:0"`
	CategoryID             int64        `gorm:"not null;index"`
	Category               Category     `gorm:"foreignKey:CategoryID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT"`
	Level                  CourseLevel  `gorm:"type:varchar(20);not null"`
	ThumbnailURL           string       `gorm:"type:varchar(500);default:''"`
	Status                 CourseStatus `gorm:"type:varchar(20);not null;default:'draft'"`
	Rating                 float64      `gorm:"type:decimal(3,2);not null;default:0"`
	EnrollmentCount        int64        `gorm:"not null;default:0"`
}

type CourseWithProgress struct {
	Course
	CompletedComponents int
	TotalComponents     int
	EnrolledAt          time.Time
}
