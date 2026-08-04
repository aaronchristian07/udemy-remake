package main

import (
	"fmt"
	"log"
	"log/slog"
	"os"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/config"
	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/delivery/http"
	deliveryhttp "github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/delivery/http"
	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
	authpb "github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/pb/auth"
	coursepb "github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/pb/course"
	grpcclient "github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/repository/grpc"
	pg "github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/repository/postgres"
	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/usecase"
	"github.com/gin-gonic/gin"
	"github.com/midtrans/midtrans-go"
	"github.com/midtrans/midtrans-go/snap"
	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func main() {
	cfg := config.Load()

	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))

	db, err := gorm.Open(postgres.Open(cfg.DBString), &gorm.Config{TranslateError: true})
	if err != nil {
		log.Fatalf("failed to connect to database: %s", err)
	}
	if err := db.AutoMigrate(
		&domain.CartItem{},
		&domain.LecturerBalance{},
		&domain.Transaction{},
		&domain.TransactionItem{},
		&domain.Withdrawal{},
	); err != nil {
		log.Fatalf("failed to run migrations: %s", err)
	}
	if err := db.Exec(`
		CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_one_pending_per_user
		ON transactions (user_id) WHERE status = 'pending'`).Error; err != nil {
		log.Fatalf("failed to create pending-transaction index: %s", err)
	}

	authConn, err := grpc.NewClient(
		cfg.AuthGRPCAddr,
		grpc.WithTransportCredentials(insecure.NewCredentials()),
	)
	if err != nil {
		log.Fatalf("failed to dial auth-service: %v", err)
	}
	defer authConn.Close()

	courseConn, err := grpc.NewClient(
		cfg.CourseGRPCAddr,
		grpc.WithTransportCredentials(insecure.NewCredentials()),
	)
	if err != nil {
		log.Fatalf("failed to dial course-service: %v", err)
	}
	defer courseConn.Close()

	fmt.Println("auth and course services dialed successfully")

	authClient := grpcclient.NewAuthGRPCClient(authpb.NewAuthServiceClient(authConn))
	courseClient := grpcclient.NewCourseGRPCClient(coursepb.NewCourseServiceClient(courseConn))

	cartRepo := pg.NewCartRepository(db)
	txRepo := pg.NewTransactionRepository(db)
	balanceRepo := pg.NewLecturerBalanceRepository(db)
	withdrawalRepo := pg.NewWithdrawalRepository(db)
	earningsRepo := pg.NewEarningsRepository(db)

	var midtransEnv midtrans.EnvironmentType
	if cfg.MidtransEnv == "production" {
		midtransEnv = midtrans.Production
	} else {
		midtransEnv = midtrans.Sandbox
	}

	var sc snap.Client
	sc.New(cfg.MidtransServerKey, midtransEnv)

	cartUC := usecase.NewCartUsecase(cartRepo, courseClient)
	checkoutUC := usecase.NewCheckoutUsecase(txRepo, courseClient, authClient, sc)
	webhookUC := usecase.NewWebhookUsecase(txRepo, cartRepo, courseClient, logger)
	earningsUC := usecase.NewEarningsUsecase(earningsRepo, withdrawalRepo, balanceRepo)

	cartHandler := deliveryhttp.NewCartHandler(cartUC)
	checkoutHandler := deliveryhttp.NewCheckoutHandler(checkoutUC)
	webhookHandler := deliveryhttp.NewWebhookHandler(webhookUC, cfg.MidtransServerKey)
	earningsHandler := deliveryhttp.NewEarningsHandler(earningsUC)

	router := gin.Default()
	http.RegisterRoutes(router, cartHandler, checkoutHandler, earningsHandler, webhookHandler, authClient)
	if err := router.Run("0.0.0.0:" + cfg.HTTPPort); err != nil {
		log.Fatalf("HTTP failed to serve: %v", err)
	}
}
