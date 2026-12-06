#!/bin/bash
# Kill Maestro lock holders and waiters left behind by cancelled jobs. A live job's lockf is a
# child of its step shell; once the job is gone the lockf is re-parented to launchd (pid 1).
set -uo pipefail
lock="${A107:?}/cache/studio-ci/maestro-7001.lock"
tree() {
  local child
  for child in $(pgrep -P "$1"); do tree "$child"; done
  echo "$1"
}
# pgrep, not ps: the runner sandbox refuses to run the setuid /bin/ps.
for pid in $(pgrep -P 1 -f "^/usr/bin/lockf -k $lock "); do
  read -ra pids <<<"$(tree "$pid" | tr "\n" " ")"
  echo "::warning title=Maestro lock::Killed lock process $pid and its children, left by a cancelled job."
  kill "${pids[@]}" 2>/dev/null
  sleep 3
  kill -9 "${pids[@]}" 2>/dev/null
done
exit 0
