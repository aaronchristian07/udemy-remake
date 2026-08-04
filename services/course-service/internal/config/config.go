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
	AIServiceGRPCAddr   string

	SeaweedFilerEndpoint string
	SeaweedAccessKey     string
	SeaweedSecretKey     string
	SeaweedBucket        string
	VarnishEndpoint      string

	TemporalAddr      string
	TemporalNamespace string
}

func Load() *Config {
	err := godotenv.Load()
	if err != nil {
		log.Fatal("Failed to load env file")
	}

	cfg := &Config{
		DBString:             mustEnv("DB_STRING"),
		HTTPPort:             mustEnv("HTTP_PORT"),
		GRPCPort:             mustEnv("GRPC_PORT"),
		RedisAddrs:           mustEnv("REDIS_ADDRS"),
		RedisPass:            mustEnv("REDIS_PASS"),
		AuthServiceGRPCAddr:  mustEnv("AUTH_SERVICE_GRPC_ADDR"),
		AIServiceGRPCAddr:    mustEnv("AI_SERVICE_GRPC_ADDR"),
		SeaweedFilerEndpoint: mustEnv("SEAWEED_FILER_ENDPOINT"),
		SeaweedAccessKey:     mustEnv("SEAWEED_ACCESS_KEY"),
		SeaweedSecretKey:     mustEnv("SEAWEED_SECRET_KEY"),
		VarnishEndpoint:      mustEnv("VARNISH_ENDPOINT"),
		TemporalAddr:         mustEnv("TEMPORAL_ADDR"),
		TemporalNamespace:    mustEnv("TEMPORAL_NAMESPACE"),
		SeaweedBucket:        mustEnv("SEAWEED_BUCKET"),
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
