#!/usr/bin/env sh
set -e

sh /app/scripts/generate_protos.sh

exec "$@"
