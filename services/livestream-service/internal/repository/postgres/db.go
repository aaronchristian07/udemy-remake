package postgres

import (
	"log"

	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/config"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func NewDB(cfg *config.Config) *gorm.DB {
	db, err := gorm.Open(postgres.Open(cfg.DBString), &gorm.Config{
		Logger:      logger.Default.LogMode(logger.Info),
		PrepareStmt: true,
	})
	if err != nil {
		log.Fatalf("livestream-service: failed to connect to postgres: %v", err)
	}
	return db
}
