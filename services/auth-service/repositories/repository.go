package repositories

import (
	"auth-service/models"
	"fmt"

	"gorm.io/gorm"
)

type authRepository struct {
	db_connection *gorm.DB
}

func NewAuthRepository(db_connection *gorm.DB) AuthRepository {
	return &authRepository{
		db_connection: db_connection,
	}
}

func (repo *authRepository) CreateUser(user *models.User) error {
	// idk
	// repo.db_connection.Transaction(func(tx *gorm.DB) error {
	// 	err := tx.Create(user).Error
	// 	if err != nil {
	// 		tx.Rollback()
	// 		return fmt.Errorf("Failed to verify user")
	// 	}
	// 	tx.Commit()
	// 	return nil
	// })
	// return nil

	err := repo.db_connection.Create(user).Error
	if err != nil {
		return fmt.Errorf("Failed to create user %s %s", err, err.Error())
	}
	return nil
}

func (repo *authRepository) FindByEmail(email string) (*models.User, error) {
	return nil, nil
}

func (repo *authRepository) FindByUsername(username string) (*models.User, error) {
	return nil, nil
}

func (repo *authRepository) FindByID(id string) (*models.User, error) {
	return nil, nil
}

func (repo *authRepository) MarkVerified(email string) error {
	err := repo.db_connection.Model(&models.User{}).Where("email = ?", email).Update("is_verified", true).Error
	if err != nil {
		return fmt.Errorf("Failed to verify user | %s | %s", err, err.Error())
	}
	return nil
}
