package main

import (
	"fmt"
	"log"
	"strconv"
	"strings"
	"time"

	coursepb "github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/pb/course"
	grpcclient "github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/repository/grpc"
	seaweedfs "github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/repository/seaweedfs"
	repository "github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/repository/user"
	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/usecase"
	"google.golang.org/grpc/credentials/insecure"

	cfgpkg "github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/config"
	deliverygrpc "github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/delivery/grpc"
	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/delivery/http"
	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"
	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/mailer"
	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/repository/cache"

	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
	"google.golang.org/grpc"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func main() {
	cfg := cfgpkg.Load()

	smtpPortInt, err := strconv.Atoi(cfg.SMTPPort)
	if err != nil {
		log.Fatalf("failed to convert SMTP_PORT to int: %s", err)
	}

	// db, err := gorm.Open(postgres.Open(config.DBString))

	dsn := fmt.Sprintf("host=%s user=%s password=%s dbname=%s port=%s",
		cfg.DBHost, cfg.DBUser, cfg.DBPassword, cfg.DBName, cfg.DBPort)
	db, err := gorm.Open(postgres.Open(dsn))
	if err != nil {
		log.Fatalf("failed to connect to database: %s", err)
	}
	fmt.Println("running migration")
	if err := db.AutoMigrate(&domain.User{}); err != nil {
		log.Fatalf("failed to run migrations: %s", err)
	}
	fmt.Println("ran migration")

	courseConn, err := grpc.NewClient(
		cfg.CourseGRPCAddr,
		grpc.WithTransportCredentials(insecure.NewCredentials()),
	)
	if err != nil {
		log.Fatalf("failed to dial course-service: %v", err)
	}
	defer courseConn.Close()

	courseClient := grpcclient.NewCourseGRPCClient(coursepb.NewCourseServiceClient(courseConn))

	clusterClient := redis.NewClusterClient(&redis.ClusterOptions{
		Addrs:        strings.Split(cfg.RedisAddrs, ","),
		Password:     cfg.RedisPass,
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
	smtpMailer := mailer.NewSMTPMailer(cfg.SMTPHost, smtpPortInt, cfg.SMTPUser, cfg.SMTPPass)

	uploadS3 := cfgpkg.NewS3Client(cfg.SeaweedFilerEndpoint, cfg.SeaweedAccessKey, cfg.SeaweedSecretKey)
	presignS3 := cfgpkg.NewS3Client(cfg.VarnishEndpoint, cfg.SeaweedAccessKey, cfg.SeaweedSecretKey)

	uploadStorage := seaweedfs.NewStorageRepository(uploadS3, cfg.SeaweedBucket)
	presignStorage := seaweedfs.NewStorageRepository(presignS3, cfg.SeaweedBucket)

	authUsecase := usecase.NewAuthUsecase(userRepo, otpStore, refreshStore, tokenBlacklist, smtpMailer, cfg, courseClient, presignStorage)
	authHandler := http.NewAuthHandler(authUsecase, cfg)
	profileHandler := http.NewProfileHandler(userRepo, uploadStorage, cfg)

	router := gin.Default()
	http.RegisterRoutes(router, authUsecase, authHandler, profileHandler, tokenBlacklist, cfg)

	go deliverygrpc.StartGRPCServer(authUsecase, cfg.GRPCPort)

	if err := router.Run("0.0.0.0:" + cfg.HTTPPort); err != nil {
		log.Fatalf("HTTP failed to serve: %v", err)
	}
}
