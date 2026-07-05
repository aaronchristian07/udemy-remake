package config

import (
	"fmt"
	"log"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	DBString   string
	DBHost     string
	DBPort     string
	DBName     string
	DBUser     string
	DBPassword string
	RedisAddrs string
	RedisPass  string
	SMTPHost   string
	SMTPPort   string
	SMTPUser   string
	SMTPPass   string
	JWTSecret  string
	HTTPPort   string
}

func Load() Config {
	err := godotenv.Load()
	if err != nil {
		// log.Fatal("Failed to load env file")
		fmt.Println("Failed to load env file")
	}

	return Config{
		DBString:   mustEnv("DB_STRING"),
		DBHost:     mustEnv("DB_HOST"),
		DBPort:     mustEnv("DB_PORT"),
		DBName:     mustEnv("DB_NAME"),
		DBUser:     mustEnv("DB_USER"),
		DBPassword: mustEnv("POSTGRES_PASSWORD"),
		RedisAddrs: mustEnv("REDIS_ADDRS"),
		RedisPass:  mustEnv("REDIS_PASS"),
		SMTPHost:   mustEnv("SMTP_HOST"),
		SMTPPort:   mustEnv("SMTP_PORT"),
		SMTPUser:   mustEnv("SMTP_USER"),
		SMTPPass:   mustEnv("SMTP_PASS"),
		JWTSecret:  mustEnv("JWT_SECRET"),
		HTTPPort:   mustEnv("HTTP_PORT"),
	}
}

func mustEnv(key string) string {
	v := os.Getenv(key)
	if v == "" {
		// log.Fatalf("required env var %s is not set", key)
		log.Printf("required env var %s is not set", key)
	}
	return v
}
