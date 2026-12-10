#!/usr/bin/env bash
# The caller supplies the CLI and its arguments after acquiring host resources.
set -uo pipefail
[[ ${1:-} =~ ^[0-9]+$ && $# -ge 2 ]] || exit 64
timeout=$((10#$1))
shift

set -m
SECONDS=0
"$@" &
pid=$!
set +m

# Maestro can leave a driver child running. Target the invocation's process group.
stop_maestro() {
  kill -TERM -- "-$pid" 2>/dev/null || return 0
  sleep 10
  kill -KILL -- "-$pid" 2>/dev/null || true
}
trap 'stop_maestro; exit 143' TERM
trap 'stop_maestro; exit 130' INT

while kill -0 "$pid" 2>/dev/null; do
  remaining=$((timeout - SECONDS))
  if (( remaining <= 0 )); then
    echo "::warning::flow exceeded ${timeout}s — killing maestro (wedged xcuitest driver?)" >&2
    stop_maestro
    wait "$pid" 2>/dev/null
    exit 124
  fi
  sleep "$((remaining < 5 ? remaining : 5))"
done
wait "$pid"
