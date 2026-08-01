package main

import (
	"context"
	"log"

	"go.temporal.io/sdk/client"
	"go.temporal.io/sdk/worker"
	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"

	"github.com/Acad600-TPA/WEB-AO-261/services/video-worker/internal/activity"
	"github.com/Acad600-TPA/WEB-AO-261/services/video-worker/internal/config"
	"github.com/Acad600-TPA/WEB-AO-261/services/video-worker/internal/storage"
	"github.com/Acad600-TPA/WEB-AO-261/services/video-worker/internal/workflow"
)

func main() {
	cfg := config.Load()

	storageClient := storage.New(cfg.SeaweedFilerEndpoint, cfg.SeaweedAccessKey, cfg.SeaweedSecretKey)

	courseConn, err := grpc.NewClient(
		cfg.CourseServiceGRPCAddr,
		grpc.WithTransportCredentials(insecure.NewCredentials()),
	)
	if err != nil {
		log.Fatalf("failed to dial course-service: %v", err)
	}
	defer courseConn.Close()

	temporalClient, err := client.Dial(client.Options{
		HostPort:  cfg.TemporalAddr,
		Namespace: cfg.TemporalNamespace,
	})
	if err != nil {
		log.Fatalf("failed to connect to Temporal: %v", err)
	}
	defer temporalClient.Close()

	activityCtx := context.Background()
	activityCtx = storage.WithClient(activityCtx, storageClient)
	activityCtx = activity.WithCourseServiceConn(activityCtx, courseConn)

	w := worker.New(temporalClient, cfg.TaskQueue, worker.Options{
		MaxConcurrentActivityExecutionSize: 2,
		BackgroundActivityContext:          activityCtx,
	})

	w.RegisterWorkflow(workflow.TranscodeVideoWorkflow)

	w.RegisterActivity(activity.TranscodeActivity)
	w.RegisterActivity(activity.MarkReadyActivity)
	w.RegisterActivity(activity.GenerateMasterPlaylistActivity)

	log.Printf("video-worker starting, task queue: %s", cfg.TaskQueue)
	if err := w.Run(worker.InterruptCh()); err != nil {
		log.Fatalf("worker exited: %v", err)
	}
}
