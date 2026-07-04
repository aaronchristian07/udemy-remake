package main

import (
	"log"
	"strconv"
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

	db, err := gorm.Open(postgres.Open(config.DBString))
	if err != nil {
		log.Fatalf("failed to connect to database: %s", err)
	}
	if err := db.AutoMigrate(&domain.User{}); err != nil {
		log.Fatalf("failed to run migrations: %s", err)
	}

	client := redis.NewClient(&redis.Options{
		Addr:         config.RedisAddr,
		DialTimeout:  10 * time.Second,
		ReadTimeout:  30 * time.Second,
		WriteTimeout: 30 * time.Second,
		PoolSize:     10,
		PoolTimeout:  30 * time.Second,
	})

	userRepo := repository.NewUserRepository(db)
	otpStore := cache.NewRedisOTPStore(client)
	tokenBlacklist := cache.NewRedisTokenBlacklist(client)
	refreshStore := cache.NewRedisRefreshStore(client)
	smtpMailer := mailer.NewSMTPMailer(config.SMTPHost, smtpPortInt, config.SMTPUser, config.SMTPPass)

	authUsecase := usecase.NewAuthUsecase(userRepo, otpStore, refreshStore, tokenBlacklist, smtpMailer, config)
	authHandler := http.NewAuthHandler(authUsecase)

	router := gin.Default()
	http.RegisterRoutes(router, authHandler, tokenBlacklist, config)
	router.Run(":8080")
}
