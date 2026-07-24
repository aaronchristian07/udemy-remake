package main

import (
	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/config"
	pg "github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/repository/postgres"
)

func main() {
	cfg := config.Load()

	db := pg.NewDB(cfg)
}
