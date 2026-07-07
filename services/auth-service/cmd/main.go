package main

import (
	"fmt"
	"log"
	"strconv"
	"strings"
	"time"

	"auth-service/internal/config"
	"auth-service/internal/delivery/http"
	"auth-service/internal/domain"
	"auth-service/internal/mailer"
	"auth-service/internal/repository/cache"
	repository "auth-service/internal/repository/user"
	"auth-service/internal/usecase"

	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func main() {
	config := config.Load()

	smtpPortInt, err := strconv.Atoi(config.SMTPPort)
	if err != nil {
		log.Fatalf("failed to convert SMTP_PORT to int: %s", err)
	}

	// db, err := gorm.Open(postgres.Open(config.DBString))

	dsn := fmt.Sprintf("host=%s user=%s password=%s dbname=%s port=%s",
		config.DBHost, config.DBUser, config.DBPassword, config.DBName, config.DBPort)
	db, err := gorm.Open(postgres.Open(dsn))
	if err != nil {
		log.Fatalf("failed to connect to database: %s", err)
	}
	if err := db.AutoMigrate(&domain.User{}); err != nil {
		log.Fatalf("failed to run migrations: %s", err)
	}

	clusterClient := redis.NewClusterClient(&redis.ClusterOptions{
		Addrs:        strings.Split(config.RedisAddrs, ","),
		Password:     config.RedisPass,
		DialTimeout:  10 * time.Second,
		ReadTimeout:  30 * time.Second,
		WriteTimeout: 30 * time.Second,
		PoolSize:     10,
		PoolTimeout:  30 * time.Second,
	})

	userRepo := repository.NewUserRepository(db)
	otpStore := cache.NewRedisOTPStore(clusterClient)
	tokenBlacklist := cache.NewRedisTokenBlacklist(clusterClient)
	refreshStore := cache.NewRedisRefreshStore(clusterClient)
	smtpMailer := mailer.NewSMTPMailer(config.SMTPHost, smtpPortInt, config.SMTPUser, config.SMTPPass)

	authUsecase := usecase.NewAuthUsecase(userRepo, otpStore, refreshStore, tokenBlacklist, smtpMailer, config)
	authHandler := http.NewAuthHandler(authUsecase)

	router := gin.Default()
	http.RegisterRoutes(router, &authUsecase, authHandler, tokenBlacklist, config)
	router.Run(fmt.Sprintf(":%s", config.HTTPPort))
}
