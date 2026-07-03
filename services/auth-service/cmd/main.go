package main

import (
	"log"
	"strconv"

	"auth-service/internal/config"
	"auth-service/internal/delivery/http"
	"auth-service/internal/domain"
	"auth-service/internal/mailer"
	"auth-service/internal/repository/cache"
	repository "auth-service/internal/repository/user"
	"auth-service/internal/usecase"

	"github.com/gin-gonic/gin"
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

	userRepo := repository.NewUserRepository(db)
	otpStore := cache.NewRedisOTPStore(config.RedisAddr)
	smtpMailer := mailer.NewSMTPMailer(config.SMTPHost, smtpPortInt, config.SMTPUser, config.SMTPPass)

	authUsecase := usecase.NewAuthUsecase(userRepo, otpStore, smtpMailer, config)
	authHandler := http.NewAuthHandler(authUsecase)

	router := gin.Default()
	http.RegisterRoutes(router, authHandler, config)
	router.Run(":8080")
}
