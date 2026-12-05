#!/usr/bin/env bash
#
# run each maestro flow as its own invocation, retrying ONLY the flow that
# fails. the previous harness re-ran the WHOLE suite on any failure and only
# passed on a single fully-clean attempt, so a transient flake landing on a
# DIFFERENT flow each attempt could never go green even though every flow
# passed at least once (observed on iOS Native: attempt 1 failed `Select`,
# attempt 2 failed `OpenApp`, each passed on the other attempt -> suite red).
#
# per-flow retry isolates a flake to its own flow and keeps the other flows'
# passes, so the suite goes green as long as every flow passes within its
# own attempt budget.
#
# configuration (env vars, all optional):
#   FLOWS_DIR      directory of flow .yaml files            (default: ./flows)
#   BUNDLE_ID      app to terminate between attempts        (default: com.thestralui.thestraluitestapp)
#   MAX_ATTEMPTS   local attempts per flow (CI records only the first)
#   SKIP_FLOWS     space-separated basenames to skip; these are util
#                  sub-flows / warm-ups, not standalone tests
#                                                            (default: "OpenApp.yaml WarmUp.yaml")
#   METRO_PID_FILE if the pid in this file is dead, abort    (default: metro-pid in the temporary directory)
#   FLOW_TIMEOUT   hard timeout (seconds) per flow attempt; a wedged xcuitest
#                  driver makes `maestro test` hang with no exit, so without it
#                  the loop never advances and the job sits idle until the
#                  runner's 45-min cap                        (default: 360)
#   MAESTRO_DEVICE_ID
#                  simulator UDID to target explicitly        (default: booted)
#   MAESTRO_APP_PATH
#                  built app restored when clearState leaves it uninstalled
#
# pass one or more flow paths as arguments to run only those flows. with no
# arguments, every yaml flow in FLOWS_DIR is discovered as before.
#
# NOT using `set -e`: a failing/timed-out `maestro test` is expected and handled inline.

set -uo pipefail

FLOWS_DIR="${FLOWS_DIR:-./flows}"
BUNDLE_ID="${BUNDLE_ID:-com.thestralui.thestraluitestapp}"
MAX_ATTEMPTS="${MAX_ATTEMPTS:-3}"
SKIP_FLOWS="${SKIP_FLOWS-OpenApp.yaml WarmUp.yaml}"
metro_temp="${RUNNER_TEMP:-/tmp}"
METRO_PID_FILE="${METRO_PID_FILE:-$metro_temp/metro-pid}"
FLOW_TIMEOUT="${FLOW_TIMEOUT:-360}"
MAESTRO_DEVICE_ID="${MAESTRO_DEVICE_ID:-}"
MAESTRO_APP_PATH="${MAESTRO_APP_PATH:-}"

if [ -n "${CI:-}" ]; then
  MAX_ATTEMPTS=1
  gate="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/scripts/gates/test-reports.gate.ts"
  reports="$(mktemp -d "${RUNNER_TEMP:-/tmp}/maestro-junit.XXXXXX")" || exit 1
fi

maestro_cmd=(maestro)
if [ -n "${MAESTRO_PLATFORM:-}" ]; then
  maestro_cmd+=(--platform "$MAESTRO_PLATFORM")
fi
if [ -n "$MAESTRO_DEVICE_ID" ]; then
  maestro_cmd+=(--device "$MAESTRO_DEVICE_ID")
fi

metro_alive() {
  local pid
  pid="$(cat "$METRO_PID_FILE" 2>/dev/null || true)"
  [ -z "$pid" ] && return 0 # no tracked pid -> nothing to check
  kill -0 "$pid" 2>/dev/null
}

recover_sim() {
  echo "recovering simulator state (terminate app, keep Hermes bytecode cache)..."
  xcrun simctl terminate "${MAESTRO_DEVICE_ID:-booted}" "$BUNDLE_ID" 2>/dev/null || true

  if [ -n "$MAESTRO_APP_PATH" ] && ! xcrun simctl get_app_container "${MAESTRO_DEVICE_ID:-booted}" "$BUNDLE_ID" app > /dev/null 2>&1; then
    if [ ! -d "$MAESTRO_APP_PATH" ]; then
      echo "::error::app is missing after the failed flow and MAESTRO_APP_PATH is invalid"
      exit 1
    fi

    echo "restoring app removed by the interrupted clearState..."
    xcrun simctl install "${MAESTRO_DEVICE_ID:-booted}" "$MAESTRO_APP_PATH"
    app_ready=false
    for attempt in $(seq 1 30); do
      if xcrun simctl get_app_container "${MAESTRO_DEVICE_ID:-booted}" "$BUNDLE_ID" app > /dev/null 2>&1; then
        app_ready=true
        break
      fi
      echo "waiting for app registration (attempt $attempt/30)"
      sleep 1
    done
    if [ "$app_ready" != "true" ]; then
      echo "::error::restored app did not register within 30 seconds"
      exit 1
    fi
  fi

  sleep 2
  if ! metro_alive; then
    echo "::error::Metro died during test run — aborting (every retry would fail)"
    tail -50 "$metro_temp/metro.log" 2>/dev/null || true
    exit 1
  fi
}

# run `maestro test <flow>` with a hard per-attempt timeout. when the iOS
# xcuitest driver wedges (e.g. "Request for viewHierarchy failed, code: 500"),
# maestro hangs with no exit — without a timeout the retry loop below never
# advances and the whole job sits idle until the runner's 45-min cap (observed:
# a 28-min hang on one flow that then got force-cancelled = red CI for a flake).
# on timeout we SIGTERM then SIGKILL maestro's PROCESS GROUP — `set -m` gives the
# backgrounded job its own pgid, so killing -$pid also reaps the child
# xcodebuild/driver processes — then recover_sim resets state and the next
# attempt re-establishes a fresh driver. returns maestro's exit code, or 124.
run_flow_with_timeout() {
  local flow="$1"
  set -m
  if [ -n "${CI:-}" ]; then
    bun "$gate" capture "$report" || return 1
    "${maestro_cmd[@]}" test "$flow" --no-ansi --format junit --output "$report" &
  else
    "${maestro_cmd[@]}" test "$flow" --no-ansi &
  fi
  local pid=$!
  set +m
  local waited=0
  while kill -0 "$pid" 2>/dev/null; do
    if [ "$waited" -ge "$FLOW_TIMEOUT" ]; then
      echo "::warning::flow exceeded ${FLOW_TIMEOUT}s — killing maestro (wedged xcuitest driver?)"
      kill -TERM -"$pid" 2>/dev/null || kill -TERM "$pid" 2>/dev/null
      sleep 10
      kill -KILL -"$pid" 2>/dev/null || kill -KILL "$pid" 2>/dev/null
      wait "$pid" 2>/dev/null
      return 124
    fi
    sleep 5
    waited=$((waited + 5))
  done
  wait "$pid" || return $?
  if [ -n "${CI:-}" ]; then
    bun "$gate" maestro "$flow" "$report" || return 1
  fi
}

if [ "$#" -gt 0 ]; then
  flows=("$@")
else
  shopt -s nullglob
  flows=("$FLOWS_DIR"/*.yaml "$FLOWS_DIR"/*.yml)
  shopt -u nullglob
fi

if [ "${#flows[@]}" -eq 0 ]; then
  echo "::error::no flow files found in $FLOWS_DIR"
  exit 1
fi

failed=""
executed=0
for flow in "${flows[@]}"; do
  if [ ! -f "$flow" ]; then
    echo "::error::flow file not found: $flow"
    exit 1
  fi
  base="$(basename "$flow")"
  case " $SKIP_FLOWS " in
    *" $base "*)
      echo "skipping util sub-flow: $base"
      continue
      ;;
  esac

  name="${base%.*}"
  report="${reports:-/tmp}/$name.xml"
  executed=$((executed + 1))
  passed=false
  for attempt in $(seq 1 "$MAX_ATTEMPTS"); do
    echo "::group::$name (attempt $attempt/$MAX_ATTEMPTS)"
    if run_flow_with_timeout "$flow"; then
      passed=true
      echo "::endgroup::"
      echo "✓ $name passed (attempt $attempt/$MAX_ATTEMPTS)"
      break
    fi
    echo "::endgroup::"
    echo "::warning::$name failed (attempt $attempt/$MAX_ATTEMPTS)"
    if [ "$attempt" -lt "$MAX_ATTEMPTS" ]; then
      recover_sim
    fi
  done
  if [ "$passed" = false ]; then
    failed="$failed $name"
  fi
done

if [ "$executed" -eq 0 ]; then
  echo "::error::No standalone Maestro flows executed"
  exit 1
fi

if [ -n "$failed" ]; then
  echo "::error::flows failed after $MAX_ATTEMPTS attempts:$failed"
  exit 1
fi

echo "all flows passed"
