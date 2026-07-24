package config

import (
	"log"
	"os"
)

type Config struct {
	DBString       string
	HTTPPort       string
	GRPCPort       string
	RedisAddrs     string
	AuthGRPCAddr   string
	CourseGRPCAddr string
}

func Load() Config {
	return Config{
		DBString:   mustEnv("DB_STRING"),
		HTTPPort:   mustEnv("HTTP_PORT"),
		GRPCPort:   mustEnv("GRPC_PORT"),
		RedisAddrs: mustEnv("REDIS_ADDRS"),

		AuthGRPCAddr:   mustEnv("AUTH_SERVICE_GRPC_ADDR"),
		CourseGRPCAddr: mustEnv("COURSE_SERVICE_GRPC_ADDR"),
	}
}

func mustEnv(key string) string {
	v := os.Getenv(key)
	if v == "" {
		log.Fatalf("required env var %s is not set", key)
	}
	return v
}
