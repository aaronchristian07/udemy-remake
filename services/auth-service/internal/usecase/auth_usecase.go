package usecase

import (
	"context"
	"errors"
	"fmt"
	"math/rand"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/config"
	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"

	jwt "github.com/golang-jwt/jwt/v5"

	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"golang.org/x/oauth2"
	"golang.org/x/oauth2/google"
	googleoauth "google.golang.org/api/oauth2/v2"
	"google.golang.org/api/option"
)

var ErrLecturerGoogleLogin = errors.New("lecturers cannot sign in with Google")

const otpTTLSeconds = 120
const tokenBlacklistTTL = 300

const accessTokenTTL = 15 * time.Minute
const refreshTokenTTL = 7 * 24 * time.Hour

type AuthUsecase interface {
	FindUserById(ctx context.Context, userID int64) (*domain.UserProfile, error)
	CreateUser(ctx context.Context, req *domain.CreateUserRequest) (*domain.User, error)
	SendVerificationCode(ctx context.Context, email string) error
	VerifyCode(ctx context.Context, email, inputCode string) error
	IssueAuthTokens(ctx context.Context, userID, username, role string) (string, string, error)
	VerifyOTPAndIssueToken(ctx context.Context, email, inputCode string) (string, error)
	ValidateToken(ctx context.Context, accessToken string) (bool, string, string, string, error)
	ResetPassword(ctx context.Context, email, newPassword, tokenString string) error
	ChangePassword(ctx context.Context, email, newPassword string) error
	UpdateProfile(ctx context.Context, userID int64, req *domain.UpdateProfileRequest) error
	Login(ctx context.Context, identifier, password string) (*domain.UserResponse, string, string, error)
	Refresh(ctx context.Context, refreshToken string) (string, error)
	Logout(ctx context.Context, refreshToken, accessToken string) error
	GoogleLogin(ctx context.Context, code string) (*domain.UserResponse, string, string, error)
}

type authUsecase struct {
	userRepo          domain.UserRepository
	otpStore          domain.OTPStore
	refreshStore      domain.RefreshStore
	tokenBlacklist    domain.TokenBlacklist
	mailer            domain.Mailer
	cfg               config.Config
	courseClient      domain.CourseClient
	storageRepository domain.StorageRepository
}

func NewAuthUsecase(
	userRepo domain.UserRepository,
	otpStore domain.OTPStore,
	refreshStore domain.RefreshStore,
	tokenBlacklist domain.TokenBlacklist,
	mailer domain.Mailer,
	cfg config.Config,
	courseClient domain.CourseClient,
	storageRepository domain.StorageRepository,
) AuthUsecase {
	return &authUsecase{
		userRepo:          userRepo,
		otpStore:          otpStore,
		refreshStore:      refreshStore,
		tokenBlacklist:    tokenBlacklist,
		mailer:            mailer,
		cfg:               cfg,
		courseClient:      courseClient,
		storageRepository: storageRepository,
	}
}

func (u *authUsecase) CreateUser(ctx context.Context, req *domain.CreateUserRequest) (*domain.User, error) {
	if req.Password != req.ConfirmPassword {
		return nil, fmt.Errorf("Passwords don't match")
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("failed to hash password: %w", err)
	}

	pfp := "/avatar.png"
	hashStr := string(hash)
	newUser := &domain.User{
		Username:       req.Username,
		Email:          req.Email,
		Password:       &hashStr,
		Role:           "user",
		IsVerified:     false,
		DateOfBirth:    &req.DateOfBirth,
		ProfilePicture: &pfp,
	}

	if err := u.userRepo.CreateUser(ctx, newUser); err != nil {
		return nil, fmt.Errorf("failed to create user: %w", err)
	}

	if err := u.SendVerificationCode(ctx, req.Email); err != nil {
		return nil, fmt.Errorf("user created but failed to send verification email: %w", err)
	}

	return newUser, nil
}

func (u *authUsecase) SendVerificationCode(ctx context.Context, email string) error {
	code := fmt.Sprintf("%06d", rand.Intn(1000000))
	err := u.otpStore.Set(ctx, email, code, otpTTLSeconds)
	if err != nil {
		return fmt.Errorf("failed to store otp: %w", err)
	}
	if err := u.mailer.SendOTP(email, code); err != nil {
		return fmt.Errorf("failed to send verification code: %w", err)
	}

	return nil
}

func (u *authUsecase) VerifyCode(ctx context.Context, email, inputCode string) error {
	stored, err := u.otpStore.Get(ctx, email)
	if err != nil {
		return fmt.Errorf("OTP not found or has expired")
	}
	if stored != inputCode {
		return fmt.Errorf("Wrong OTP")
	}
	if err := u.userRepo.MarkVerified(ctx, email); err != nil {
		return err
	}
	return u.otpStore.Delete(ctx, email)
}

func (u *authUsecase) VerifyOTPAndIssueToken(ctx context.Context, email, inputCode string) (string, error) {
	err := (*u).VerifyCode(ctx, email, inputCode)
	if err != nil {
		return "", fmt.Errorf("OTP not found or has expired")
	}

	tokenString, err := (*u).CreatePasswordResetToken(email)
	if err != nil {
		return "", err
	}
	return tokenString, nil
}

func (u *authUsecase) CreatePasswordResetToken(email string) (string, error) {
	claims := jwt.MapClaims{
		"sub":     email,
		"iat":     time.Now().Unix(),
		"exp":     time.Now().Add(tokenBlacklistTTL * time.Second).Unix(),
		"purpose": "password_reset",
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	secretKey := []byte(u.cfg.JWTSecret)
	tokenString, err := token.SignedString(secretKey)
	if err != nil {
		return "", fmt.Errorf("failed to sign reset password token: %w", err)
	}

	return tokenString, nil
}

func (u *authUsecase) ChangePassword(ctx context.Context, email, newPassword string) error {
	hash, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		return fmt.Errorf("failed to hash password: %w", err)
	}

	if err := u.userRepo.UpdatePassword(ctx, email, string(hash)); err != nil {
		return err
	}

	return nil
}

func (u *authUsecase) UpdateProfile(ctx context.Context, userID int64, req *domain.UpdateProfileRequest) error {
	updates := make(map[string]interface{})
	if req.Username != nil {
		updates["username"] = *req.Username
	}
	if req.Email != nil {
		updates["email"] = *req.Email
	}
	if req.Bio != nil {
		updates["bio"] = *req.Bio
	}
	if req.ProfilePicture != nil {
		updates["profile_picture"] = *req.ProfilePicture
	}

	if len(updates) == 0 {
		return fmt.Errorf("no fields to update")
	}

	if err := u.userRepo.UpdateProfile(ctx, userID, updates); err != nil {
		return err
	}

	return nil
}

func (u *authUsecase) ResetPassword(ctx context.Context, email, newPassword, tokenString string) error {
	hash, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		return fmt.Errorf("failed to hash password: %w", err)
	}

	if err := u.userRepo.UpdatePassword(ctx, email, string(hash)); err != nil {
		return err
	}

	if err := u.tokenBlacklist.Blacklist(ctx, tokenString, tokenBlacklistTTL); err != nil {
		return err
	}

	return nil
}

func (u *authUsecase) IssueAccessToken(userID, username, role string) (string, error) {
	claims := jwt.MapClaims{
		"sub":      userID,
		"username": username,
		"role":     role,
		"jti":      uuid.NewString(),
		"exp":      time.Now().Add(accessTokenTTL).Unix(),
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(u.cfg.JWTSecret))
}

func (u *authUsecase) FindUserById(ctx context.Context, userID int64) (*domain.UserProfile, error) {
	user, err := u.userRepo.FindByID(ctx, userID)
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, fmt.Errorf("Null user")
	}

	courseStats, err := u.courseClient.GetUserCourseStats(ctx, userID)
	if err != nil {
		return nil, fmt.Errorf("failed to get user stats: %w", err)
	}

	var profilePic *string
	if user.ProfilePicture != nil && *user.ProfilePicture != "" {
		key := *user.ProfilePicture
		if strings.HasPrefix(key, "http://") || strings.HasPrefix(key, "https://") {
			// Google-hosted avatars are already a fully-formed URL — presigning
			// would treat the URL itself as a SeaweedFS object key.
			profilePic = &key
		} else if url, err := u.storageRepository.Presign(ctx, key, 24*time.Hour); err == nil {
			profilePic = &url
		}
	}

	var dateOfBirth string
	if user.DateOfBirth != nil {
		dateOfBirth = *user.DateOfBirth
	}

	return &domain.UserProfile{
		ID:             user.ID,
		Username:       user.Username,
		Email:          user.Email,
		Role:           user.Role,
		ProfilePic:     profilePic,
		Bio:            user.Bio,
		DateOfBirth:    dateOfBirth,
		EnrolledCount:  courseStats.EnrolledCount,
		CompletedCount: courseStats.CompletedCount,
	}, nil
}

func (u *authUsecase) Login(ctx context.Context, identifier, password string) (*domain.UserResponse, string, string, error) {
	user, err := u.userRepo.FindByEmailOrUsername(ctx, identifier)
	if err != nil {
		return nil, "", "", fmt.Errorf("Invalid credentials or user does not exist")
	}
	if user == nil {
		return nil, "", "", fmt.Errorf("Invalid credentials or user does not exist")
	}
	if !user.IsVerified {
		return nil, "", "", fmt.Errorf("Account not verified")
	}
	if user.Password == nil {
		return nil, "", "", fmt.Errorf("Invalid credentials or user does not exist")
	}
	if err := bcrypt.CompareHashAndPassword([]byte(*user.Password), []byte(password)); err != nil {
		return nil, "", "", fmt.Errorf("Invalid credentials or user does not exist")
	}

	userIDStr := fmt.Sprintf("%d", user.ID)

	accessToken, refreshToken, err := u.IssueAuthTokens(ctx, userIDStr, user.Username, user.Role)
	if err != nil {
		fmt.Println("fail to issue tokens")
		return nil, "", "", err
	}

	userResponse := domain.ToUserResponse(user)
	return &userResponse, accessToken, refreshToken, nil
}

func (u *authUsecase) ValidateToken(ctx context.Context, accessToken string) (bool, string, string, string, error) {
	claims := jwt.MapClaims{}

	token, err := jwt.ParseWithClaims(accessToken, &claims, func(t *jwt.Token) (interface{}, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method")
		}
		return []byte(u.cfg.JWTSecret), nil
	})
	if err != nil || !token.Valid {
		return false, "", "", "", err
	}

	isBlacklisted, err := u.tokenBlacklist.IsBlacklisted(ctx, accessToken)
	if err != nil {
		return false, "", "", "", err
	}
	if isBlacklisted {
		return false, "", "", "", fmt.Errorf("token revoked")
	}

	userID := claims["sub"].(string)
	role := claims["role"].(string)
	jti := claims["jti"].(string)

	return true, userID, role, jti, nil
}

func (u *authUsecase) IssueAuthTokens(ctx context.Context, userID, username, role string) (string, string, error) {
	accessToken, err := u.IssueAccessToken(userID, username, role)
	if err != nil {
		fmt.Println("fail to issue access token")
		return "", "", err
	}

	refreshToken := uuid.NewString()
	if err := u.refreshStore.StoreRefreshToken(ctx, refreshToken, userID, refreshTokenTTL); err != nil {
		fmt.Println("fail to issue refresh token")
		return "", "", err
	}

	return accessToken, refreshToken, nil
}

func (u *authUsecase) Refresh(ctx context.Context, refreshToken string) (string, error) {
	userID, err := u.refreshStore.GetRefreshToken(ctx, refreshToken)
	if err != nil {
		return "", fmt.Errorf("invalid or expired refresh token")
	}

	userIDInt, err := strconv.ParseInt(userID, 10, 64)
	if err != nil {
		return "", fmt.Errorf("failed to parse user ID: %w", err)
	}

	user, err := u.userRepo.FindByID(ctx, userIDInt)
	if err != nil {
		return "", err
	}

	return u.IssueAccessToken(fmt.Sprintf("%d", user.ID), user.Username, user.Role)
}

func (u *authUsecase) Logout(ctx context.Context, refreshToken, accessToken string) error {
	if err := u.refreshStore.DeleteRefreshToken(ctx, refreshToken); err != nil {
		return err
	}

	if accessToken != "" {
		if err := u.tokenBlacklist.Blacklist(ctx, accessToken, tokenBlacklistTTL); err != nil {
			return err
		}
	}

	return nil
}

func (u *authUsecase) googleOAuthConfig() *oauth2.Config {
	return &oauth2.Config{
		ClientID:     u.cfg.GoogleClientID,
		ClientSecret: u.cfg.GoogleClientSecret,
		RedirectURL:  u.cfg.GoogleRedirectURI,
		Scopes:       []string{"openid", "email", "profile"},
		Endpoint:     google.Endpoint,
	}
}

func (u *authUsecase) GoogleLogin(ctx context.Context, code string) (*domain.UserResponse, string, string, error) {
	oauthCfg := u.googleOAuthConfig()

	token, err := oauthCfg.Exchange(ctx, code)
	if err != nil {
		return nil, "", "", fmt.Errorf("oauth exchange failed: %w", err)
	}

	httpClient := oauthCfg.Client(ctx, token)
	svc, err := googleoauth.NewService(ctx, option.WithHTTPClient(httpClient))
	if err != nil {
		return nil, "", "", fmt.Errorf("google oauth service: %w", err)
	}

	info, err := svc.Userinfo.Get().Do()
	if err != nil {
		return nil, "", "", fmt.Errorf("google userinfo: %w", err)
	}

	existing, err := u.userRepo.FindByGoogleID(ctx, info.Id)
	if err != nil {
		return nil, "", "", err
	}
	if existing != nil && existing.Role == "lecturer" {
		return nil, "", "", ErrLecturerGoogleLogin
	}

	user := existing
	if user == nil {
		googleID := info.Id
		picture := info.Picture
		user = &domain.User{
			Username:       sanitizeUsername(info.Email),
			Email:          info.Email,
			GoogleID:       &googleID,
			Role:           "user",
			IsVerified:     true,
			ProfilePicture: &picture,
		}
		if err := u.userRepo.UpsertGoogleUser(ctx, user); err != nil {
			return nil, "", "", err
		}
	}

	idStr := strconv.FormatInt(user.ID, 10)
	accessToken, refreshToken, err := u.IssueAuthTokens(ctx, idStr, user.Username, user.Role)
	if err != nil {
		return nil, "", "", err
	}

	userResponse := domain.ToUserResponse(user)
	return &userResponse, accessToken, refreshToken, nil
}

// sanitizeUsername derives a username from the email prefix.
// Replaces non-alphanumeric/underscore characters with underscores.
func sanitizeUsername(email string) string {
	parts := strings.SplitN(email, "@", 2)
	base := regexp.MustCompile(`[^a-zA-Z0-9_]`).ReplaceAllString(parts[0], "_")
	if len(base) < 3 {
		base = base + "_user"
	}
	return base
}
