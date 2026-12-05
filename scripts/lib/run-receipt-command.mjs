import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execute = promisify(execFile)

export async function runReceiptCommand(command, args, options) {
  try {
    const result = execute(command, args, { ...options, encoding: 'utf8' })
    result.child.stdin.end()
    const { stdout } = await result
    return { ok: true, output: stdout }
  } catch (error) {
    return {
      ok: false,
      output: `${error.stdout ?? ''}${error.stderr ?? ''}`,
      signal: error.signal,
    }
  }
}

// Launch Vite directly so a compiler signal remains distinct from a failed check.
export async function runViteBuild(packageUrl, args, options) {
  const cli = fileURLToPath(new URL('./bin/vite.js', packageUrl))
  const command = [cli, 'build', ...args]
  const result = await runReceiptCommand(process.execPath, command, options)
  if (
    result.signal === 'SIGSEGV' &&
    process.env.RUNNER_ENVIRONMENT === 'self-hosted' &&
    process.platform === 'linux' &&
    process.arch === 'x64' &&
    existsSync('/sys/devices/system/cpu/cpu0/regs/identification/midr_el1')
  ) {
    console.warn('Retrying Vite build after SIGSEGV on emulated Linux')
    return runReceiptCommand(process.execPath, command, options)
  }
  return result
}
