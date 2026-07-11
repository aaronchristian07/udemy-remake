package config

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	DBString   string
	RedisAddrs string
	RedisPass  string
	HTTPPort   string
	GRPCPort   string
}

func Load() Config {
	err := godotenv.Load()
	if err != nil {
		log.Fatal("Failed to load env file")
		// log.Println("Failed to load env file")
	}

	return Config{
		DBString:   mustEnv("DB_STRING"),
		RedisAddrs: mustEnv("REDIS_ADDRS"),
		RedisPass:  mustEnv("REDIS_PASS"),
		HTTPPort:   mustEnv("HTTP_PORT"),
		GRPCPort:   mustEnv("GRPC_PORT"),
	}
}

func mustEnv(key string) string {
	v := os.Getenv(key)
	if v == "" {
		log.Fatalf("required env var %s is not set", key)
		// log.Printf("required env var %s is not set", key)
	}
	return v
}
