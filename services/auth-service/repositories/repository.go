package repositories

import (
	"auth-service/models"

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
	err := repo.db_connection.Create(user).Error
	if err != nil {
		return err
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

func (repo *authRepository) MarkVerified(userID string) error {
	return nil
}
