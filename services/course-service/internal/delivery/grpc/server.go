package grpc

import (
	"log"
	"net"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"

	coursepb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/course"

	"google.golang.org/grpc"
)

func StartGRPCServer(enrollUsecase domain.EnrollmentUsecase, courseUsecase domain.CourseUsecase, componentUsecase domain.ComponentUsecase, port string) {
	lis, err := net.Listen("tcp", "0.0.0.0:"+port)
	if err != nil {
		log.Fatalf("course gRPC failed to listen: %v", err)
	}
	grpcServer := grpc.NewServer()
	coursepb.RegisterCourseServiceServer(grpcServer, NewCourseServer(enrollUsecase, courseUsecase, componentUsecase))
	log.Printf("course gRPC server listening on :%s", port)
	if err := grpcServer.Serve(lis); err != nil {
		log.Fatalf("course gRPC failed to serve: %v", err)
	}
}
