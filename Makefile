PROTO_DIR := proto

.PHONY: proto-gen copy-pb-auth copy-pb-course copy-pb-payment copy-pb-chat copy-pb-video-worker copy-pb-ai proto copy-pb-livestream copy-pb-ai proto proto-gen-python-gen-python

proto-gen:
	protoc \
		--proto_path=$(PROTO_DIR) \
		--go_out=$(PROTO_DIR) --go_opt=paths=source_relative \
		--go-grpc_out=$(PROTO_DIR) --go-grpc_opt=paths=source_relative \
		$(PROTO_DIR)/course/course.proto \
		$(PROTO_DIR)/ai/ai.proto

copy-pb-auth:
	if not exist "services\auth-service\internal\pb\course" mkdir services\auth-service\internal\pb\course
	copy "$(PROTO_DIR)\course\course.pb.go" "services\auth-service\internal\pb\course\"
	copy "$(PROTO_DIR)\course\course_grpc.pb.go" "services\auth-service\internal\pb\course\"

copy-pb-course:
	if not exist "services\course-service\internal\pb\course" mkdir services\course-service\internal\pb\course
	copy "$(PROTO_DIR)\course\course.pb.go" "services\course-service\internal\pb\course\"
	copy "$(PROTO_DIR)\course\course_grpc.pb.go" "services\course-service\internal\pb\course\"

copy-pb-payment:
	if not exist "services\payment-service\internal\pb\course" mkdir services\payment-service\internal\pb\course
	copy "$(PROTO_DIR)\course\course.pb.go" "services\payment-service\internal\pb\course\"
	copy "$(PROTO_DIR)\course\course_grpc.pb.go" "services\payment-service\internal\pb\course\"

copy-pb-chat:
	if not exist "services\chat-service\internal\pb\course" mkdir services\chat-service\internal\pb\course
	copy "$(PROTO_DIR)\course\course.pb.go" "services\chat-service\internal\pb\course\"
	copy "$(PROTO_DIR)\course\course_grpc.pb.go" "services\chat-service\internal\pb\course\"

copy-pb-livestream:
	if not exist "services\livestream-service\internal\pb\course" mkdir services\livestream-service\internal\pb\course
	copy "$(PROTO_DIR)\course\course.pb.go" "services\livestream-service\internal\pb\course\"
	copy "$(PROTO_DIR)\course\course_grpc.pb.go" "services\livestream-service\internal\pb\course\"

copy-pb-video-worker:
	if not exist "services\video-worker\internal\pb\course" mkdir services\video-worker\internal\pb\course
	copy "$(PROTO_DIR)\course\course.pb.go" "services\video-worker\internal\pb\course\"
	copy "$(PROTO_DIR)\course\course_grpc.pb.go" "services\video-worker\internal\pb\course\"

copy-pb-ai:
	if not exist "services\course-service\internal\pb\ai" mkdir services\course-service\internal\pb\ai
	copy "$(PROTO_DIR)\ai\ai.pb.go" "services\course-service\internal\pb\ai\"
	copy "$(PROTO_DIR)\ai\ai_grpc.pb.go" "services\course-service\internal\pb\ai\"

proto: proto-gen copy-pb-auth copy-pb-course copy-pb-payment copy-pb-chat copy-pb-video-worker copy-pb-livestream copy-pb-ai

proto-gen-python:
	cd services/ai-service && python -m grpc_tools.protoc \
		-I ../../proto \
		--python_out=app/delivery/grpc/pb \
		--grpc_python_out=app/delivery/grpc/pb \
		../../proto/ai/ai.proto ../../proto/auth/auth.proto ../../proto/course/course.proto