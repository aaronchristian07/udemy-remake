package postgres

import (
	"log"

	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/domain"
	"gorm.io/gorm"
)

func Migrate(db *gorm.DB) {
	if err := db.AutoMigrate(&domain.Livestream{}); err != nil {
		log.Fatalf("livestream-service: automigrate failed: %v", err)
	}

	ddl := []string{
		`DROP TRIGGER IF EXISTS trig_livestreams_search_vector ON livestreams`,
		`DROP FUNCTION IF EXISTS livestreams_search_vector_update()`,
		`DROP INDEX IF EXISTS idx_livestreams_search_vector`,
		`ALTER TABLE livestreams DROP COLUMN IF EXISTS search_vector`,

		`CREATE INDEX IF NOT EXISTS idx_livestreams_bm25
            ON livestreams USING bm25 ((coalesce(title, '') || ' ' || coalesce(description, '')))
            WITH (text_config='english')`,
	}

	for _, stmt := range ddl {
		if err := db.Exec(stmt).Error; err != nil {
			log.Fatalf("livestream-service: migration DDL failed: %v\nStatement: %s", err, stmt)
		}
	}

	log.Println("livestream-service: database migration complete")
}
