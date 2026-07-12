PROTO_DIR := proto

.PHONY: proto-gen copy-pb-auth copy-pb-course copy-pb-payment copy-pb-chat proto

proto-gen:
	protoc \
		--proto_path=$(PROTO_DIR) \
		--go_out=$(PROTO_DIR) --go_opt=paths=source_relative \
		--go-grpc_out=$(PROTO_DIR) --go-grpc_opt=paths=source_relative \
		$(PROTO_DIR)/auth/auth.proto

copy-pb-auth:
	if not exist "services\auth-service\internal\pb\auth" mkdir services\auth-service\internal\pb\auth
	copy "$(PROTO_DIR)\auth\auth.pb.go" "services\auth-service\internal\pb\auth\"
	copy "$(PROTO_DIR)\auth\auth_grpc.pb.go" "services\auth-service\internal\pb\auth\"

copy-pb-course:
	if not exist "services\course-service\internal\pb\auth" mkdir services\course-service\internal\pb\auth
	copy "$(PROTO_DIR)\auth\auth.pb.go" "services\course-service\internal\pb\auth\"
	copy "$(PROTO_DIR)\auth\auth_grpc.pb.go" "services\course-service\internal\pb\auth\"

copy-pb-payment:
	if not exist "services\payment-service\internal\pb\auth" mkdir services\payment-service\internal\pb\auth
	copy "$(PROTO_DIR)\auth\auth.pb.go" "services\payment-service\internal\pb\auth\"
	copy "$(PROTO_DIR)\auth\auth_grpc.pb.go" "services\payment-service\internal\pb\auth\"

copy-pb-chat:
	if not exist "services\chat-service\internal\pb\auth" mkdir services\chat-service\internal\pb\auth
	copy "$(PROTO_DIR)\auth\auth.pb.go" "services\chat-service\internal\pb\auth\"
	copy "$(PROTO_DIR)\auth\auth_grpc.pb.go" "services\chat-service\internal\pb\auth\"

proto: proto-gen copy-pb-auth copy-pb-course copy-pb-payment copy-pb-chat