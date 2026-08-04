package main

import (
	"context"
	"fmt"
	"log"
	"strings"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/delivery/http/handler"
	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/repository/cache"
	grpcrepo "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/repository/grpc"
	pg "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/repository/postgres"
	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/repository/seaweedfs"
	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
	"go.temporal.io/sdk/client"
	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/config"
	grpcdelivery "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/delivery/grpc"
	aipb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/ai"
	authpb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/auth"
	coursepb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/course"
	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/usecase"
)

func main() {
	cfg := config.Load()

	db, err := gorm.Open(postgres.Open(cfg.DBString))
	if err != nil {
		log.Fatalf("failed to connect to database: %s", err)
	}
	fmt.Println("running course migration")
	if err := db.AutoMigrate(
		&domain.Course{},
		&domain.Category{},
		&domain.Module{},
		&domain.Component{},
		&domain.Enrollment{},
		&domain.ComponentCompletion{},
		&domain.CourseRating{},
		&domain.QuizQuestion{},
	); err != nil {
		log.Fatalf("failed to run migrations: %s", err)
	}

	_ = db.Exec(`
        ALTER TABLE courses
            ADD COLUMN IF NOT EXISTS search_vector tsvector
                GENERATED ALWAYS AS (
                    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
                    setweight(to_tsvector('english', coalesce(description, '')), 'B')
                ) STORED;

        CREATE INDEX IF NOT EXISTS idx_courses_search_vector
            ON courses USING GIN (search_vector);
    `).Error

	fmt.Println("ran course migration")

	clusterClient := redis.NewClusterClient(&redis.ClusterOptions{
		Addrs:        strings.Split(cfg.RedisAddrs, ","),
		Password:     cfg.RedisPass,
		DialTimeout:  10 * time.Second,
		ReadTimeout:  30 * time.Second,
		WriteTimeout: 30 * time.Second,
		PoolSize:     10,
		PoolTimeout:  30 * time.Second,
	})

	trendingCache := cache.NewTrendingStore(clusterClient)

	courseRepo := pg.NewCourseRepository(db, trendingCache)
	categoryRepo := pg.NewCategoryRepository(db)
	moduleRepo := pg.NewModuleRepository(db)
	componentRepo := pg.NewComponentRepository(db)
	completionRepo := pg.NewCompletionRepository(db)
	ratingRepo := pg.NewRatingRepository(db)
	enrollRepo := pg.NewEnrollmentRepository(db)
	quizRepo := pg.NewQuizRepository(db)

	authConn, err := grpc.NewClient(
		cfg.AuthServiceGRPCAddr,
		grpc.WithTransportCredentials(insecure.NewCredentials()),
	)
	if err != nil {
		log.Fatalf("failed to dial auth-service: %v", err)
	} else {
		log.Println("auth service successfully dialed")
	}
	defer authConn.Close()

	authClient := authpb.NewAuthServiceClient(authConn)

	aiConn, err := grpc.NewClient(
		cfg.AIServiceGRPCAddr,
		grpc.WithTransportCredentials(insecure.NewCredentials()),
	)
	if err != nil {
		log.Fatalf("failed to dial ai-service: %v", err)
	} else {
		log.Println("ai service successfully dialed")
	}
	defer aiConn.Close()

	aiClient := grpcrepo.NewAIGRPCClient(aipb.NewAIServiceClient(aiConn))

	uploadS3 := config.NewS3Client(cfg.SeaweedFilerEndpoint, cfg.SeaweedAccessKey, cfg.SeaweedSecretKey)
	presignS3 := config.NewS3Client(cfg.VarnishEndpoint, cfg.SeaweedAccessKey, cfg.SeaweedSecretKey)

	uploadStorage := seaweedfs.NewStorageRepository(uploadS3, cfg.SeaweedBucket)
	presignStorage := seaweedfs.NewStorageRepository(presignS3, cfg.SeaweedBucket)

	temporalClient, err := client.Dial(client.Options{
		HostPort:  cfg.TemporalAddr,
		Namespace: cfg.TemporalNamespace,
	})
	if err != nil {
		log.Fatalf("failed to connect to Temporal: %v", err)
	}
	defer temporalClient.Close()

	courseUC := usecase.NewCourseUsecase(courseRepo, categoryRepo, authClient)
	moduleUC := usecase.NewModuleUsecase(moduleRepo, courseRepo)
	componentUC := usecase.NewComponentUsecase(componentRepo, completionRepo, ratingRepo, moduleRepo, courseRepo)
	enrollUC := usecase.NewEnrollmentUsecase(enrollRepo, courseRepo)
	quizUC := usecase.NewQuizUsecase(quizRepo, courseRepo, componentRepo, completionRepo, enrollRepo)
	documentUC := usecase.NewDocumentUsecase(courseRepo, componentRepo, enrollRepo, uploadStorage, aiClient)
	videoUC := usecase.NewVideoUsecase(courseRepo, componentRepo, enrollRepo, uploadStorage, presignStorage, temporalClient)

	go documentUC.RetryPendingEmbeddings(context.Background())

	enrollmentHandler := handler.NewEnrollmentHandler(enrollUC, authClient)
	courseHandler := handler.NewCourseHandler(courseUC, authClient)
	moduleHandler := handler.NewModuleHandler(moduleUC, authClient)
	componentHandler := handler.NewComponentHandler(componentUC, enrollRepo, authClient)
	quizHandler := handler.NewQuizHandler(quizUC, authClient)
	documentHandler := handler.NewDocumentHandler(documentUC, authClient)
	videoHandler := handler.NewVideoHandler(videoUC, authClient)

	router := gin.Default()
	handler.RegisterRoutes(
		router,
		courseHandler,
		componentHandler,
		enrollmentHandler,
		moduleHandler,
		quizHandler,
		documentHandler,
		videoHandler,
	)

	grpcServer := grpc.NewServer()
	coursepb.RegisterCourseServiceServer(grpcServer, grpcdelivery.NewCourseServer(enrollUC, courseUC, componentUC))

	go grpcdelivery.StartGRPCServer(enrollUC, courseUC, componentUC, cfg.GRPCPort)

	if err := router.Run("0.0.0.0:" + cfg.HTTPPort); err != nil {
		log.Fatalf("HTTP failed to serve: %v", err)
	}
}
