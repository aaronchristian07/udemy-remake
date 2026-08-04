package config

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	DBString     string
	DBHost       string
	DBPort       string
	DBName       string
	DBUser       string
	DBPassword   string
	RedisAddrs   string
	RedisPass    string
	SMTPHost     string
	SMTPPort     string
	SMTPUser     string
	SMTPPass     string
	JWTSecret    string
	HTTPPort     string
	GRPCProtocol string
	GRPCPort     string

	CourseGRPCAddr       string
	SeaweedFilerEndpoint string
	SeaweedAccessKey     string
	SeaweedSecretKey     string
	SeaweedBucket        string
	VarnishEndpoint      string

	GoogleClientID     string
	GoogleClientSecret string
	GoogleRedirectURI  string
	FrontendOrigin     string
}

func Load() Config {
	err := godotenv.Load()
	if err != nil {
		log.Fatal("Failed to load env file")
	}

	return Config{
		DBString:             mustEnv("DB_STRING"),
		DBHost:               mustEnv("DB_HOST"),
		DBPort:               mustEnv("DB_PORT"),
		DBName:               mustEnv("DB_NAME"),
		DBUser:               mustEnv("DB_USER"),
		DBPassword:           mustEnv("POSTGRES_PASSWORD"),
		RedisAddrs:           mustEnv("REDIS_ADDRS"),
		RedisPass:            mustEnv("REDIS_PASS"),
		SMTPHost:             mustEnv("SMTP_HOST"),
		SMTPPort:             mustEnv("SMTP_PORT"),
		SMTPUser:             mustEnv("SMTP_USER"),
		SMTPPass:             mustEnv("SMTP_PASS"),
		JWTSecret:            mustEnv("JWT_SECRET"),
		HTTPPort:             mustEnv("HTTP_PORT"),
		GRPCProtocol:         mustEnv("GRPC_PROTOCOL"),
		GRPCPort:             mustEnv("GRPC_PORT"),
		CourseGRPCAddr:       mustEnv("COURSE_SERVICE_GRPC_ADDR"),
		SeaweedFilerEndpoint: mustEnv("SEAWEED_FILER_ENDPOINT"),
		SeaweedAccessKey:     mustEnv("SEAWEED_ACCESS_KEY"),
		SeaweedSecretKey:     mustEnv("SEAWEED_SECRET_KEY"),
		SeaweedBucket:        mustEnv("SEAWEED_BUCKET"),
		VarnishEndpoint:      mustEnv("VARNISH_ENDPOINT"),
		GoogleClientID:       mustEnv("GOOGLE_CLIENT_ID"),
		GoogleClientSecret:   mustEnv("GOOGLE_CLIENT_SECRET"),
		GoogleRedirectURI:    mustEnv("GOOGLE_REDIRECT_URI"),
		FrontendOrigin:       mustEnv("FRONTEND_ORIGIN"),
	}
}

func mustEnv(key string) string {
	v := os.Getenv(key)
	if v == "" {
		log.Fatalf("required env var %s is not set", key)
	}
	return v
}
