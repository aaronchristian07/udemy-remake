package postgres

import (
	"log"

	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/config"
	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/domain"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func NewDB(cfg config.Config) *gorm.DB {
	db, err := gorm.Open(postgres.Open(cfg.DBString), &gorm.Config{
		Logger:      logger.Default.LogMode(logger.Info),
		PrepareStmt: true,
	})
	if err != nil {
		log.Fatalf("chat-service: failed to open gorm DB: %v", err)
	}

	sqlDB, err := db.DB()
	if err != nil {
		log.Fatalf("chat-service: failed to get underlying sql.DB: %v", err)
	}
	sqlDB.SetMaxOpenConns(20)
	sqlDB.SetMaxIdleConns(5)

	migrate(db)
	return db
}

func migrate(db *gorm.DB) {
	if err := db.AutoMigrate(
		&domain.Conversation{},
		&domain.Message{},
	); err != nil {
		log.Fatalf("chat-service: AutoMigrate failed: %v", err)
	}

	db.Exec(`
		DO $$ BEGIN
			IF NOT EXISTS (
				SELECT 1 FROM pg_constraint WHERE conname = 'uq_conversation'
			) THEN
				ALTER TABLE conversations
					ADD CONSTRAINT uq_conversation
					UNIQUE (user_id, lecturer_id, course_id);
			END IF;
		END $$;
	`)

	log.Println("chat-service: schema migration complete")
}
