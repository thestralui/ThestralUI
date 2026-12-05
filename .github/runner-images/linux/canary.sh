#!/usr/bin/env bash
set -euo pipefail

# Register with a fresh repository registration token on stdin. After the
# measurement finishes, stop the idle listener with docker stop a107-linux-arm-1
# on the a107 socket below. Its registration survives removal of the container.
root=/Users/AI-Test/bs-test/a107
export DOCKER_CONFIG="$root/home/.docker"
unset DOCKER_CONTEXT
export DOCKER_HOST="unix://$root/home/.config/colima/a107/docker.sock"

name=a107-linux-arm-1
state="$name-state"
image=a107/gh-runner:2.338.2-arm64
container=(--rm --init --pull=never --platform linux/arm64 --name "$name")
caches=(bun npm browsers turbo)
paths=(.bun/install/cache .npm .cache/ms-playwright .cache/turbo)

case "${1:-}" in
  build)
    slot="$root/ops/vm-slot"
    status=$("$root/ops/vm-slot.sh" status)
    if [[ " $status " != *" slot=free "* || -e "$slot" ]]; then
      echo "Deferring the image build ($status)." >&2
      exit 75
    fi
    recipe="$(dirname "$0")/Dockerfile"
    base=ghcr.io/actions/actions-runner:2.338.2@sha256:73f9d0dfeb4407929795093a3dc9097fda582646610d445b28860e294e020b93
    # The classic builder applies CPU limits to every RUN and removes its
    # intermediate containers when the build request is cancelled.
    DOCKER_BUILDKIT=0 docker build --platform linux/arm64 --pull=false --rm --force-rm \
      --cpuset-cpus 0,1 --cpu-shares 128 --build-arg "RUNNER_BASE=$base" \
      -t "$image" - < "$recipe" &
    build_pid=$!
    trap 'kill -TERM "$build_pid" 2>/dev/null || :; wait "$build_pid" 2>/dev/null || :' EXIT
    trap 'exit 130' INT
    trap 'exit 143' TERM HUP
    while kill -0 "$build_pid" 2>/dev/null; do
      if [[ -e "$slot" ]]; then
        echo "Measurement slot acquired. Stopping the image build. Retry when free." >&2
        exit 75
      fi
      sleep 0.25
    done
    result=0
    wait "$build_pid" || result=$?
    trap - EXIT INT TERM HUP
    exit "$result"
    ;;
  provision)
    for cache in "${caches[@]}"; do
      docker volume create "a107-linux-$cache-arm64"
    done
    ;;
  register)
    docker run "${container[@]}" -i --cpuset-cpus 0,1 --cpu-shares 128 --memory 1g \
      -v "$state:/home/runner/state" "$image" bash -ceu '
        cd /home/runner
        umask 077
        unset ACTIONS_RUNNER_PRINT_LOG_TO_STDOUT
        sudo chown "$(id -u):$(id -g)" state
        chmod 700 state
        files=(.runner .credentials .credentials_rsaparams)
        if [[ -d state/registration ]]; then
          for file in "${files[@]}"; do test -s "state/registration/$file"; done
          exit 0
        fi
        IFS= read -r ACTIONS_RUNNER_INPUT_TOKEN || :
        if [[ -z "$ACTIONS_RUNNER_INPUT_TOKEN" ]]; then
          echo "A repository registration token is required on stdin." >&2
          exit 1
        fi
        export ACTIONS_RUNNER_INPUT_TOKEN
        ./config.sh --unattended --disableupdate --no-default-labels \
          --url https://github.com/thestralui/ThestralUI --name "$1" \
          --labels a107-linux-arm64 --work _work
        unset ACTIONS_RUNNER_INPUT_TOKEN
        staging=$(mktemp -d state/.registration.XXXXXX)
        for file in "${files[@]}"; do install -m 600 "$file" "$staging/$file"; done
        mv "$staging" state/registration
      ' _ "$name"
    ;;
  start)
    docker volume inspect "$state" >/dev/null
    mounts=(-v "$state:/home/runner/state:ro")
    for index in "${!caches[@]}"; do
      volume="a107-linux-${caches[index]}-arm64"
      docker volume inspect "$volume" >/dev/null
      mounts+=(-v "$volume:/home/runner/${paths[index]}")
    done
    docker run "${container[@]}" -d --cpus 6 --cpu-shares 2048 --memory 24g --shm-size 2g \
      "${mounts[@]}" "$image" bash -ceu '
        cd /home/runner
        unset ACTIONS_RUNNER_PRINT_LOG_TO_STDOUT
        for file in .runner .credentials .credentials_rsaparams; do
          install -m 600 "state/registration/$file" "$file"
        done
        exec ./run.sh
      '
    ;;
  *)
    echo "Usage: $0 build | provision | register | start" >&2
    exit 2
    ;;
esac
