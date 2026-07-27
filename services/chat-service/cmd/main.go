package main

import (
	"log"

	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/config"
	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/delivery/http"
	deliveryhttp "github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/delivery/http"
	authpb "github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/pb/auth"
	coursepb "github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/pb/course"
	grpcclient "github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/repository/grpc"
	pg "github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/repository/postgres"
	"github.com/Acad600-TPA/WEB-AO-261/services/chat-service/internal/usecase"
	"github.com/gin-gonic/gin"
	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"
)

func main() {
	cfg := config.Load()

	db := pg.NewDB(cfg)

	convRepo := pg.NewConversationRepository(db)
	msgRepo := pg.NewMessageRepository(db)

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

	authClient := grpcclient.NewAuthGRPCClient(authpb.NewAuthServiceClient(authConn))
	courseClient := grpcclient.NewCourseGRPCClient(coursepb.NewCourseServiceClient(courseConn))

	hub := deliveryhttp.NewHub()

	chatUC := usecase.NewChatUsecase(convRepo, msgRepo, authClient, courseClient, hub)

	handler := deliveryhttp.NewChatHandler(chatUC, authClient, hub)

	r := gin.Default()
	http.RegisterRoutes(r, handler)

	addr := ":" + cfg.HTTPPort
	log.Printf("chat-service: listening on %s", addr)
	if err := r.Run(addr); err != nil {
		log.Fatalf("chat-service: server error: %v", err)
	}
}
