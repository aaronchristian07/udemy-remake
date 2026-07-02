package main

import (
	"auth-service/controllers"
	"auth-service/models"
	"auth-service/repositories"
	"auth-service/services"
	"log"
	"os"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func main() {
	err := godotenv.Load()
	if err != nil {
		log.Fatal("Failed to load env file")
	}

	dbString := os.Getenv("POSTGRESQL_CONN")
	redisUrl := os.Getenv("REDIS_URL")
	smtpHost := os.Getenv("SMTP_HOST")
	smtpPort := os.Getenv("SMTP_PORT")
	smtpUser := os.Getenv("SMTP_USER")
	smtpPass := os.Getenv("SMTP_PASS")

	db, err := gorm.Open(postgres.Open(dbString))
	db.AutoMigrate(&models.User{})

	smtpPortInt, err := strconv.Atoi(smtpPort)
	if err != nil {
		log.Fatalf("[main] failed to convert env port number to an integer: %s", err)
	}

	authRepo := repositories.NewAuthRepository(db)
	mailer := services.NewMailer(smtpHost, smtpPortInt, smtpUser, smtpPass)
	authService := services.NewAuthService(authRepo, redisUrl, mailer)
	authController := controllers.NewAuthController(authService)

	router := gin.Default()

	router.POST("/auth/register", authController.RegisterUser)
	router.POST("/auth/verify-otp", authController.VerifyCode)
	router.Run(":8080")
}
