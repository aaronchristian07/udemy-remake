package seaweedfs

import (
	"context"
	"io"
	"time"

	"github.com/Acad600-TPA/WEB-AO-261/services/livestream-service/internal/domain"
	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	presign "github.com/aws/aws-sdk-go-v2/service/s3"
)

const bucket = "esdemy"

type storageRepository struct {
	s3        *s3.Client
	presigner *s3.PresignClient
	bucket    string
}

func NewStorageRepository(client *s3.Client, bucket string) domain.StorageRepository {
	return &storageRepository{
		s3:        client,
		presigner: s3.NewPresignClient(client),
		bucket:    bucket,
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

func (r *storageRepository) Download(ctx context.Context, key string) (io.ReadCloser, int64, string, error) {
	out, err := r.s3.GetObject(ctx, &s3.GetObjectInput{
		Bucket: aws.String(r.bucket),
		Key:    aws.String(key),
	})
	if err != nil {
		return nil, 0, "", err
	}
	contentType := aws.ToString(out.ContentType)
	if contentType == "" {
		contentType = "application/octet-stream"
	}
	return out.Body, aws.ToInt64(out.ContentLength), contentType, nil
}

func (r *storageRepository) Delete(ctx context.Context, key string) error {
	_, err := r.s3.DeleteObject(ctx, &s3.DeleteObjectInput{
		Bucket: aws.String(bucket),
		Key:    aws.String(key),
	})
	return err
}
