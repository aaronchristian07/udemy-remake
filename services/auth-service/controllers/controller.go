package controllers

import (
	"auth-service/models"
	"auth-service/services"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
)

type AuthController struct {
	authService *services.AuthService
}

func NewAuthController(authService *services.AuthService) *AuthController {
	return &AuthController{
		authService: authService,
	}
}

func (authController *AuthController) RegisterUser(ctx *gin.Context) {
	var form models.CreateUserRequest
	err := ctx.ShouldBindJSON(&form)

	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "Failed to bind JSON input (create user)"})
		return
	}

	user, err := authController.authService.CreateUser(ctx.Request.Context(), &form)
	if err != nil {
		log.Printf("error upon create user: %s\n", err)
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	if user == nil {
		log.Println("user nil after creation")
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": "No user was created"})
		return
	}

	ctx.JSON(http.StatusCreated, gin.H{
		"message": "Successfully created user",
		"data": gin.H{
			"username":      form.Username,
			"email":         form.Email,
			"date_of_birth": form.DateOfBirth,
		}})
}

func (authController *AuthController) VerifyCode(ctx *gin.Context) {
	var form models.VerifyUserRequest
	err := ctx.ShouldBindJSON(&form)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"message": "Failed to bind JSON input (verify code)"})
		return
	}

	err = authController.authService.VerifyCode(ctx.Request.Context(), form.Email, form.InputCode)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
}
