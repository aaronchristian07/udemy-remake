package grpc

import (
	"log"
	"net"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"

	pb "github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/pb"

	"google.golang.org/grpc"
)

func StartGRPCServer(authUsecase domain.AuthUsecase, port string) {
	lis, err := net.Listen("tcp", "0.0.0.0:"+port)
	if err != nil {
		log.Fatalf("gRPC failed to listen: %v", err)
	}
	grpcServer := grpc.NewServer()
	pb.RegisterAuthServiceServer(grpcServer, NewAuthServer(authUsecase))
	log.Printf("gRPC server listening on :%s", port)
	if err := grpcServer.Serve(lis); err != nil {
		log.Fatalf("gRPC failed to serve: %v", err)
	}
}
