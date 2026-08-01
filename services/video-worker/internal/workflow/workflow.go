package workflow

import (
	"fmt"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/video-worker/internal/activity"
	"github.com/Acad600-TPA/WEB-AO-261/services/video-worker/internal/domain"
	"go.temporal.io/sdk/temporal"
	"go.temporal.io/sdk/workflow"
)

func TranscodeVideoWorkflow(ctx workflow.Context, input domain.TranscodeInput) (domain.TranscodeResult, error) {
	logger := workflow.GetLogger(ctx)
	logger.Info("TranscodeVideoWorkflow started",
		"upload_id", input.UploadID,
		"component_id", input.ComponentID,
	)

	activityOpts := workflow.ActivityOptions{
		StartToCloseTimeout: 30 * time.Minute,
		RetryPolicy: &temporal.RetryPolicy{
			InitialInterval:    10 * time.Second,
			BackoffCoefficient: 2.0,
			MaximumInterval:    2 * time.Minute,
			MaximumAttempts:    3,
		},
	}
	ctx = workflow.WithActivityOptions(ctx, activityOpts)

	futures := make([]workflow.Future, len(domain.Qualities))
	for i, q := range domain.Qualities {
		futures[i] = workflow.ExecuteActivity(ctx, activity.TranscodeActivity, domain.ActivityInput{
			UploadID:    input.UploadID,
			ComponentID: input.ComponentID,
			Quality:     q,
		})
	}

	var errs []error
	for i, f := range futures {
		if err := f.Get(ctx, nil); err != nil {
			errs = append(errs, fmt.Errorf("quality %s: %w", domain.Qualities[i].Name, err))
		}
	}
	if len(errs) > 0 {
		return domain.TranscodeResult{}, fmt.Errorf("transcoding failed: %v", errs)
	}

	masterOpts := workflow.ActivityOptions{
		StartToCloseTimeout: 30 * time.Second,
		RetryPolicy: &temporal.RetryPolicy{
			MaximumAttempts: 3,
		},
	}
	if err := workflow.ExecuteActivity(
		workflow.WithActivityOptions(ctx, masterOpts),
		activity.MarkReadyActivity,
		domain.MarkReadyInput{ComponentID: input.ComponentID, UploadID: input.UploadID},
	).Get(ctx, nil); err != nil {
		return domain.TranscodeResult{}, fmt.Errorf("generate master playlist: %w", err)
	}

	logger.Info("TranscodeVideoWorkflow completed", "component_id", input.ComponentID)
	return domain.TranscodeResult{ComponentID: input.ComponentID}, nil
}
