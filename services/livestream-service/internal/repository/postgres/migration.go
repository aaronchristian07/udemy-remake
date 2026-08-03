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
		`ALTER TABLE livestreams ADD COLUMN IF NOT EXISTS search_vector tsvector`,

		`CREATE INDEX IF NOT EXISTS idx_livestreams_search_vector ON livestreams USING GIN(search_vector)`,

		`CREATE OR REPLACE FUNCTION livestreams_search_vector_update() RETURNS trigger AS $$
BEGIN
    NEW.search_vector :=
        setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(NEW.description, '')), 'B');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql`,

		`DROP TRIGGER IF EXISTS trig_livestreams_search_vector ON livestreams`,
		`CREATE TRIGGER trig_livestreams_search_vector
            BEFORE INSERT OR UPDATE OF title, description
            ON livestreams
            FOR EACH ROW EXECUTE FUNCTION livestreams_search_vector_update()`,

		`UPDATE livestreams SET search_vector =
            setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
            setweight(to_tsvector('english', coalesce(description, '')), 'B')
         WHERE search_vector IS NULL`,
	}

	for _, stmt := range ddl {
		if err := db.Exec(stmt).Error; err != nil {
			log.Fatalf("livestream-service: migration DDL failed: %v\nStatement: %s", err, stmt)
		}
	}

	log.Println("livestream-service: database migration complete")
}
