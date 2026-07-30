package main

import (
	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/config"
	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/repository/postgres"
)

func main() {
	cfg := config.Load()

	db := postgres.NewDB(cfg)
	postgres.Migrate(db)
}
