package domain

type LecturerBalance struct {
	LecturerID int64 `gorm:"primaryKey;column:lecturer_id"`
	Balance    int64 `gorm:"not null;default:0;column:balance"`
}
