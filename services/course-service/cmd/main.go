package main

import (
	"log"
	"strings"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/internal/config"
	"github.com/redis/go-redis/v9"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func main() {
	cfg := config.Load()

	db, err := gorm.Open(postgres.Open(cfg.DBString))
	if err != nil {
		log.Fatalf("failed to connect to database: %s", err)
	}

	clusterClient := redis.NewClusterClient(&redis.ClusterOptions{
		Addrs:        strings.Split(cfg.RedisAddrs, ","),
		Password:     cfg.RedisPass,
		DialTimeout:  10 * time.Second,
		ReadTimeout:  30 * time.Second,
		WriteTimeout: 30 * time.Second,
		PoolSize:     10,
		PoolTimeout:  30 * time.Second,
	})
}
