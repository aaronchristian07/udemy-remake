package main

import (
	"auth-service/controllers"
	"auth-service/models"
	"auth-service/repositories"
	"auth-service/services"
	"log"
	"os"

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

	db_string := os.Getenv("POSTGRESQL_CONN")
	db, err := gorm.Open(postgres.Open(db_string))
	db.AutoMigrate(&models.User{})

	authRepo := repositories.NewAuthRepository(db)
	authService := services.NewAuthService(authRepo)
	authController := controllers.NewAuthController(authService)

	router := gin.Default()

	router.POST("/user", authController.RegisterUser)
	router.Run(":8080")
}
