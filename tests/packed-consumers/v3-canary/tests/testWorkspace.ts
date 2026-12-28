// The release stages this canary as an isolated consumer that cannot reach the
// repository, so it keeps its own copy of repo/ci/lib/test-workspace.ts.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from 'node:fs'
import type { Socket } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// A detached reader sees EOF even if the runner's entire process group is
// killed. Keep the pipe out of the event loop so normal exit can still run.
export function createTestWorkspace(
  prefix: string,
  options?: { nodeModules: string; maxRetries?: number }
): { root: string; dispose: () => void } {
  const directory = mkdtempSync(join(realpathSync(tmpdir()), prefix))
  const maxRetries = options?.maxRetries ?? 3
  const remove = () => rmSync(directory, { recursive: true, force: true, maxRetries })
  try {
    const cleanup = spawn(
      'node',
      [
        '-e',
        `process.stdin.resume().once('end', () => {
          require('node:fs').rmSync(process.argv[1], { recursive: true, force: true, maxRetries: Number(process.argv[2]) })
        })`,
        directory,
        String(maxRetries),
      ],
      { detached: true, stdio: ['pipe', 'ignore', 'inherit'] }
    )
    cleanup.unref()
    const pipe = cleanup.stdin as Socket
    pipe.unref?.()
    function dispose() {
      process.off('exit', dispose)
      try {
        remove()
      } finally {
        pipe.end()
      }
    }
    process.once('exit', dispose)

    if (!options) return { root: directory, dispose }
    // Resolve real dependencies through the parent without mixing them into
    // fixture scans or redirecting writes to a fixture's own node_modules.
    const root = join(directory, 'project')
    mkdirSync(root)
    symlinkSync(options.nodeModules, join(directory, 'node_modules'), 'junction')
    return { root, dispose }
  } catch (error) {
    remove()
    throw error
  }
}
