FROM golang:1.26.4-alpine AS dev
WORKDIR /app
RUN apk add --no-cache git ffmpeg
RUN go install github.com/air-verse/air@latest
COPY go.mod go.sum ./
RUN go mod download
COPY . .
CMD ["air", "-c", ".air.toml"]

FROM golang:1.26.4-alpine AS builder
WORKDIR /app
RUN apk add --no-cache git
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /bin/video-worker ./cmd

FROM alpine:3.19 AS prod
RUN apk --no-cache add ffmpeg ca-certificates
COPY --from=builder /bin/video-worker /bin/video-worker
ENTRYPOINT ["/bin/video-worker"]