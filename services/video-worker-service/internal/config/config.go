package config

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	TemporalAddr      string
	TemporalNamespace string
	TaskQueue         string

	SeaweedFilerEndpoint string
	SeaweedAccessKey     string
	SeaweedSecretKey     string
	SeaweedBucket        string

	CourseServiceGRPCAddr string
}

func Load() *Config {
	_ = godotenv.Load()
	return &Config{
		TemporalAddr:          mustEnv("TEMPORAL_ADDR"),
		TemporalNamespace:     mustEnv("TEMPORAL_NAMESPACE"),
		TaskQueue:             mustEnv("TASK_QUEUE"),
		SeaweedFilerEndpoint:  mustEnv("SEAWEED_FILER_ENDPOINT"),
		SeaweedAccessKey:      mustEnv("SEAWEED_ACCESS_KEY"),
		SeaweedSecretKey:      mustEnv("SEAWEED_SECRET_KEY"),
		SeaweedBucket:         mustEnv("SEAWEED_BUCKET"),
		CourseServiceGRPCAddr: mustEnv("COURSE_SERVICE_GRPC_ADDR"),
	}
}

func mustEnv(key string) string {
	v := os.Getenv(key)
	if v == "" {
		log.Fatalf("required env var %q is not set", key)
	}
	return v
}
