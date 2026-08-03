FROM golang:1.26.4-alpine AS dev
WORKDIR /app
RUN apk add --no-cache git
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
RUN CGO_ENABLED=0 go build -o /bin/livestream-service ./cmd

FROM alpine:3.19 AS prod
RUN apk --no-cache add ca-certificates
COPY --from=builder /bin/livestream-service /bin/livestream-service
ENTRYPOINT ["/bin/livestream-service"]