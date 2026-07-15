package main

import (
	"log"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/config"
	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func main() {
	cfg := config.Load()

	db, err := gorm.Open(postgres.Open(cfg.DBString))
	if err != nil {
		log.Fatalf("failed to connect to database: %s", err)
	}
	if err := db.AutoMigrate(
		&domain.CartItem{},
		&domain.LecturerBalance{},
		&domain.Transaction{},
		&domain.TransactionItem{},
		&domain.Withdrawal{},
	); err != nil {
		log.Fatalf("failed to run migrations: %s", err)
	}
}
