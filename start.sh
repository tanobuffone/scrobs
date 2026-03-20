#!/usr/bin/env sh
# SCROBS launcher — Linux / macOS
# Usage:  ./start.sh [command]
# First time: ./start.sh setup
set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
exec node "$SCRIPT_DIR/scripts/scrobs.js" "${1:-help}" "${@:2}"
