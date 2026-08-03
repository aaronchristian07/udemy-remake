package main

import (
	"log"
	"strings"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/config"
	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/delivery/http"
	httpdelivery "github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/delivery/http"
	authpb "github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/pb/auth"
	grpcclient "github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/repository/grpc"
	lkrepo "github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/repository/livekit"
	pg "github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/repository/postgres"
	redisrepo "github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/repository/redis"
	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/repository/seaweedfs"
	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/usecase"
	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"
)

func main() {
	cfg := config.Load()

	db := pg.NewDB(cfg)
	pg.Migrate(db)

	redisClient := redis.NewClusterClient(&redis.ClusterOptions{
		Addrs:        strings.Split(cfg.RedisAddrs, ","),
		Password:     cfg.RedisPass,
		DialTimeout:  10 * time.Second,
		ReadTimeout:  30 * time.Second,
		WriteTimeout: 30 * time.Second,
		PoolSize:     10,
		PoolTimeout:  30 * time.Second,
	})

	livestreamRepo := pg.NewLivestreamRepository(db)
	viewerRepo := redisrepo.NewViewerCountRepository(redisClient)

	authConn, err := grpc.NewClient(
		cfg.AuthGRPCAddr,
		grpc.WithTransportCredentials(insecure.NewCredentials()),
	)
	if err != nil {
		log.Fatalf("failed to dial auth-service: %v", err)
	}
	defer authConn.Close()
	authClient := grpcclient.NewAuthGRPCClient(authpb.NewAuthServiceClient(authConn))

	uploadS3 := config.NewS3Client(cfg.SeaweedFilerEndpoint, cfg.SeaweedAccessKey, cfg.SeaweedSecretKey)
	presignS3 := config.NewS3Client(cfg.VarnishEndpoint, cfg.SeaweedAccessKey, cfg.SeaweedSecretKey)

	uploadStorage := seaweedfs.NewStorageRepository(uploadS3, cfg.SeaweedBucket)
	presignStorage := seaweedfs.NewStorageRepository(presignS3, cfg.SeaweedBucket)

	lkRoomClient := lkrepo.NewRoomClient(cfg.LiveKitURL, cfg.LiveKitAPIKey, cfg.LiveKitAPISecret)
	lkTokenIssuer := lkrepo.NewTokenIssuer(cfg.LiveKitAPIKey, cfg.LiveKitAPISecret)
	webhookReceiver := lkrepo.NewWebhookReceiver(cfg.LiveKitAPIKey, cfg.LiveKitAPISecret)

	livestreamUC := usecase.NewLivestreamUsecase(
		livestreamRepo,
		viewerRepo,
		authClient,
		lkRoomClient,
		lkTokenIssuer,
		uploadStorage,
		presignStorage,
		cfg,
	)

	livestreamHandler := httpdelivery.NewLivestreamHandler(livestreamUC, authClient)
	webhookHandler := httpdelivery.NewWebhookHandler(livestreamUC, viewerRepo, webhookReceiver)

	r := gin.Default()
	r.Use(gin.Recovery())

	http.RegisterRoutes(r, livestreamHandler, webhookHandler)
	// r.POST("/api/livestreams/webhook", webhookHandler.HandleLiveKitWebhook)

	log.Printf("livestream-service: listening on :%s", cfg.HTTPPort)
	if err := r.Run(":" + cfg.HTTPPort); err != nil {
		log.Fatalf("livestream-service: server error: %v", err)
	}
}
