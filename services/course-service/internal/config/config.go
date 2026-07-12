package config

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	DBString            string
	HTTPPort            string
	GRPCPort            string
	RedisAddrs          string
	RedisPass           string
	AuthServiceGRPCAddr string
}

func Load() *Config {
	err := godotenv.Load()
	if err != nil {
		log.Fatal("Failed to load env file")
		// log.Println("Failed to load env file")
	}

	cfg := &Config{
		DBString:            mustEnv("DB_STRING"),
		HTTPPort:            mustEnv("HTTP_PORT"),
		GRPCPort:            mustEnv("GRPC_PORT"),
		RedisAddrs:          mustEnv("REDIS_ADDRS"),
		RedisPass:           mustEnv("REDIS_PASS"),
		AuthServiceGRPCAddr: mustEnv("AUTH_SERVICE_GRPC_ADDR"),
	}
	return cfg
}

func mustEnv(key string) string {
	v := os.Getenv(key)
	if v == "" {
		log.Fatalf("required env var %q is not set", key)
	}
	return v
}
