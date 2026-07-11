package domain

type Module struct {
	Base
	CourseID    int64  `gorm:"not null;index"`
	Title       string `gorm:"type:varchar(200);not null"`
	Description string `gorm:"type:text;not null"`
	SortOrder   int    `gorm:"column:sort_order;not null;default:0"`
}
