package domain

type QuizQuestion struct {
	ID            int64  `gorm:"primaryKey;autoIncrement"`
	ComponentID   int64  `gorm:"not null;index"`
	Question      string `gorm:"type:text;not null"`
	OptionA       string `gorm:"type:varchar(500);not null"`
	OptionB       string `gorm:"type:varchar(500);not null"`
	OptionC       string `gorm:"type:varchar(500);not null"`
	OptionD       string `gorm:"type:varchar(500);not null"`
	CorrectOption string `gorm:"type:varchar(1);not null"` // "A" | "B" | "C" | "D"
	Reason        string `gorm:"type:text;not null"`
}