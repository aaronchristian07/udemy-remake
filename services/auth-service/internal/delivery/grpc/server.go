package grpc

import (
	"log"
	"net"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"

	authpb "github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/pb/auth"

	"google.golang.org/grpc"
)

func StartGRPCServer(authUsecase domain.AuthUsecase, port string) {
	lis, err := net.Listen("tcp", "0.0.0.0:"+port)
	if err != nil {
		log.Fatalf("gRPC failed to listen: %v", err)
	}
	grpcServer := grpc.NewServer()
	authpb.RegisterAuthServiceServer(grpcServer, NewAuthServer(authUsecase))
	log.Printf("gRPC server listening on :%s", port)
	if err := grpcServer.Serve(lis); err != nil {
		log.Fatalf("gRPC failed to serve: %v", err)
	}
}
