package config

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	DBString  string
	RedisAddr string
	SMTPHost  string
	SMTPPort  string
	SMTPUser  string
	SMTPPass  string
	JWTSecret string
}

func Load() Config {
	err := godotenv.Load()
	if err != nil {
		log.Fatal("Failed to load env file")
	}

	return Config{
		DBString:  mustEnv("DB_STRING"),
		RedisAddr: mustEnv("REDIS_ADDR"),
		SMTPHost:  mustEnv("SMTP_HOST"),
		SMTPPort:  mustEnv("SMTP_PORT"),
		SMTPUser:  mustEnv("SMTP_USER"),
		SMTPPass:  mustEnv("SMTP_PASS"),
		JWTSecret: mustEnv("JWT_SECRET"),
	}
}

func mustEnv(key string) string {
	v := os.Getenv(key)
	if v == "" {
		log.Fatalf("required env var %s is not set", key)
	}
	return v
}
