#!/bin/bash
set -euo pipefail
case ${1:-} in visual-regression|a11y-device-targets|native-cross-platform) ;; *) echo "Expected visual-regression, a11y-device-targets or native-cross-platform" >&2; exit 2 ;; esac

# The guest filesystem lives on the Studio's private Linux VM disk.
socket="$HOME/.config/colima/a107/docker.sock"
export DOCKER_HOST="${DOCKER_HOST:-unix://$socket}"
if [[ "$DOCKER_HOST" != "unix://$socket" || ! -S "$socket" ]]; then
  echo "Expected the Studio's private Linux socket." >&2
  exit 1
fi

# Export the checked-out bytes with one commit of credential-free Git history.
workspace=$(git rev-parse --show-toplevel)
revision=$(git rev-parse --verify HEAD)
metadata=$(mktemp -d "${RUNNER_TEMP:-$TMPDIR}/studio-browser-git.XXXXXX")
trap 'rm -rf "$metadata"' EXIT
(
  unset GIT_INDEX_FILE
  git init --quiet --template= "$metadata"
  git -C "$metadata" -c gc.auto=0 fetch --quiet --depth=1 --no-tags --no-recurse-submodules --no-write-fetch-head "$workspace" "$revision"
  git -C "$metadata" -c core.logAllRefUpdates=false update-ref --no-deref HEAD "$revision"
)

# Playwright 1.65.2 on Ubuntu 24.04.
image=mcr.microsoft.com/playwright@sha256:d25b33f3d4d72b7cdc149823ebe8ced8df5d9cd2ceb543cfc92e1bfac071d2e5
platform=${DOCKER_DEFAULT_PLATFORM:-linux/amd64}
workdir=/workspace
container_args=(--shm-size=1g)
if [[ $1 == a11y-device-targets ]]; then
  # Use the same unprivileged Ubuntu worker as the a11y-device-targets Actions job.
  image=a107/gh-runner@sha256:0902fc7903c617ecdd92f08223785f5ed7f5239fbb4a14a6980d3ef60976612d
  platform=linux/amd64
  workdir=/home/runner
  container_args=(
    --cpus 6 --cpu-shares 2048 --memory 24g --shm-size 2g
    -v a107-linux-bun:/home/runner/.bun/install/cache
    -v a107-linux-npm:/home/runner/.npm
    -v a107-linux-browsers:/home/runner/.cache/ms-playwright
    -v a107-linux-turbo:/home/runner/.cache/turbo
  )
fi
COPYFILE_DISABLE=1 tar -cf "$metadata/history.tar" -C "$metadata" .git
git ls-files -z | COPYFILE_DISABLE=1 tar --null -T - -cf - "@$metadata/history.tar" |
  docker --host "$DOCKER_HOST" run --rm --init -i --platform "$platform" "${container_args[@]}" \
    --env CI=true --workdir "$workdir" "$image" bash -euo pipefail -c '
      if [[ $1 == a11y-device-targets ]]; then
        workspace=$(mktemp -d "$HOME/a11y-device-targets.XXXXXX")
        cd "$workspace"
      fi
      tar --no-same-owner -xf -
      test "$(git rev-parse HEAD)" = "$2"
      test "$(git rev-list --count HEAD)" = 1
      test -z "$(git remote)"
      git read-tree HEAD
      if [[ $1 != a11y-device-targets ]]; then
        sed -i \
          -e "s|http://azure.ports.ubuntu.com/|https://ports.ubuntu.com/|" \
          -e "s|http://azure.archive.ubuntu.com/|https://azure.archive.ubuntu.com/|" \
          -e "s|http://security.ubuntu.com/|https://security.ubuntu.com/|" \
          /etc/apt/sources.list.d/ubuntu.sources
        apt-get update -qq
        apt-get install -y -qq ripgrep unzip
      fi
      version=$(cat .node-version)
      manager=$(node -p "require(\"./package.json\").packageManager")
      toolchain=$(mktemp -d)
      npm install --prefix "$toolchain" --no-audit --no-fund "node@$version" "$manager"
      export PATH="$toolchain/node_modules/.bin:$PATH"
      test "$(node --version)" = "v$version"
      test "bun@$(bun --version)" = "$manager"
      bun install --frozen-lockfile --ignore-scripts
      bun run build:js
      bun install --frozen-lockfile
      bunx --no-install playwright install chromium firefox webkit
      case "$1" in
        visual-regression) bun run gates:visual-regression ;;
        a11y-device-targets)
          ulimit -c 0
          VITEST_MAX_WORKERS=1 bun run gates:a11y-device-targets:web
          ;;
        native-cross-platform) NATIVE_CROSS_PLATFORM_LANE=web NATIVE_CROSS_PLATFORM_HOST_BROWSERS=1 bun run gates:native-cross-platform ;;
      esac
    ' studio-browser "$1" "$revision"
