package config

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	DBString string

	RedisAddrs string
	RedisPass  string

	HTTPPort string

	AuthGRPCAddr string

	LiveKitURL       string
	LiveKitPublicURL string
	LiveKitAPIKey    string
	LiveKitAPISecret string
}

func Load() *Config {
	err := godotenv.Load()
	if err != nil {
		log.Fatal("Failed to load env file")
	}

	return &Config{
		DBString:         mustEnv("DB_STRING"),
		RedisAddrs:       mustEnv("REDIS_ADDRS"),
		RedisPass:        mustEnv("REDIS_PASS"),
		HTTPPort:         mustEnv("HTTP_PORT"),
		AuthGRPCAddr:     mustEnv("AUTH_GRPC_ADDR"),
		LiveKitURL:       mustEnv("LIVEKIT_URL"),
		LiveKitPublicURL: mustEnv("LIVEKIT_PUBLIC_URL"),
		LiveKitAPIKey:    mustEnv("LIVEKIT_API_KEY"),
		LiveKitAPISecret: mustEnv("LIVEKIT_API_SECRET"),
	}
}

func mustEnv(key string) string {
	v := os.Getenv(key)
	if v == "" {
		log.Fatalf("livestream-service: required env var %s is not set", key)
	}
	return v
}
