"""Generated protobuf stubs. Never hand-edit — see scripts/generate_protos.sh.

grpc_tools emits flat, absolute imports between generated modules
(`import course_pb2 as course__pb2`), which only resolve if this directory is
itself importable as a top-level path. Adding it to sys.path here keeps that
requirement contained to this package instead of leaking into main.py or the
Dockerfile.
"""

import sys
from pathlib import Path

_PB_DIR = str(Path(__file__).resolve().parent)
if _PB_DIR not in sys.path:
    sys.path.insert(0, _PB_DIR)
