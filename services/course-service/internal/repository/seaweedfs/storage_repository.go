package seaweedfs

import (
	"context"
	"io"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	presign "github.com/aws/aws-sdk-go-v2/service/s3"
)

const bucket = "esdemy"

type storageRepository struct {
	s3        *s3.Client
	presigner *s3.PresignClient
}

func NewStorageRepository(client *s3.Client) domain.StorageRepository {
	return &storageRepository{
		s3:        client,
		presigner: s3.NewPresignClient(client),
	}
}

func (r *storageRepository) Upload(ctx context.Context, key string, body io.Reader, size int64, contentType string) error {
	_, err := r.s3.PutObject(ctx, &s3.PutObjectInput{
		Bucket:        aws.String(bucket),
		Key:           aws.String(key),
		Body:          body,
		ContentLength: aws.Int64(size),
		ContentType:   aws.String(contentType),
	})
	return err
}

func (r *storageRepository) Presign(ctx context.Context, key string, ttl time.Duration) (string, error) {
	req, err := r.presigner.PresignGetObject(ctx, &s3.GetObjectInput{
		Bucket: aws.String(bucket),
		Key:    aws.String(key),
	}, presign.WithPresignExpires(ttl))
	if err != nil {
		return "", err
	}
	return req.URL, nil
}

func (r *storageRepository) Delete(ctx context.Context, key string) error {
	_, err := r.s3.DeleteObject(ctx, &s3.DeleteObjectInput{
		Bucket: aws.String(bucket),
		Key:    aws.String(key),
	})
	return err
}
