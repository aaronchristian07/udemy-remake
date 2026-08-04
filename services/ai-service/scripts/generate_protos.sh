set -e

PROTO_DIR="${PROTO_DIR:-/app/proto}"
OUT_DIR="${OUT_DIR:-/app/app/delivery/grpc/pb}"

mkdir -p "$OUT_DIR"

python -m grpc_tools.protoc \
    -I "$PROTO_DIR/ai" \
    -I "$PROTO_DIR/auth" \
    -I "$PROTO_DIR/course" \
    --python_out="$OUT_DIR" \
    --grpc_python_out="$OUT_DIR" \
    "$PROTO_DIR/ai/ai.proto" \
    "$PROTO_DIR/auth/auth.proto" \
    "$PROTO_DIR/course/course.proto"

echo "generated python stubs into $OUT_DIR"
