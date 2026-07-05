PROTO_DIR := proto
OUT_DIR   := proto

.PHONY: proto
proto:
	find $(PROTO_DIR) -name "*.proto" | xargs -I{} protoc \
		--proto_path=$(PROTO_DIR) \
		--go_out=$(OUT_DIR) \
		--go_opt=paths=source_relative \
		--go-grpc_out=$(OUT_DIR) \
		--go-grpc_opt=paths=source_relative \
		{}