#!/usr/bin/env bun
import { resolve } from 'node:path'
import { spawn, type Subprocess } from 'bun'
import { browserMatrixProjects } from './browser-matrix-setup'

const DRIVERS = ['css', 'reanimated', 'motion'] as const
const PORT = process.env.PORT || '9000'
// The drivers run side by side, so they share the worker count the behavior run gets alone.
const workers = Number(process.env.WEB_TEST_WORKERS)
const driverWorkers = workers
  ? { WEB_TEST_WORKERS: String(Math.max(1, Math.floor(workers / DRIVERS.length))) }
  : undefined
// esbuild-register resolves tsconfig paths from the invoking app.
const harness = resolve(import.meta.dir, '../../apps/harness')
const playwright = [
  'node',
  '-r',
  'esbuild-register',
  '../../node_modules/.bin/playwright',
  'test',
  '--config',
  resolve(import.meta.dir, 'playwright.config.ts'),
]
const COLORS = {
  css: '\x1b[36m', // cyan
  reanimated: '\x1b[35m', // magenta
  motion: '\x1b[32m', // green
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  dim: '\x1b[2m',
}

async function waitForServer(port: string, timeoutMs = 120_000) {
  const start = Date.now()
  const url = `http://localhost:${port}`
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      const text = await res.text()
      if (res.ok && text.includes('id="root"')) return
    } catch {
      // Retry while the test server is starting.
    }
    await new Promise((r) => {
      setTimeout(r, 500)
    })
  }
  throw new Error(`Server on port ${port} did not start within ${timeoutMs}ms`)
}

function startServer(port: string): Subprocess {
  return spawn({
    cmd: ['bun', 'run', 'start:web'],
    cwd: harness,
    env: {
      ...process.env,
      PORT: port,
      NODE_ENV: 'development',
      DISABLE_EXTRACTION: 'true',
    },
    stdout: 'ignore',
    stderr: 'ignore',
  })
}

async function runPlaywright(args: string[], env?: Record<string, string>) {
  const proc = spawn({
    cmd: [...playwright, ...args],
    cwd: harness,
    env: {
      ...process.env,
      NODE_ENV: 'test',
      PORT,
      REUSE_SERVER: 'true',
      ...env,
    },
    stdout: 'inherit',
    stderr: 'inherit',
  })
  return proc.exited
}

async function runDriver(
  driver: string
): Promise<{ driver: string; code: number; output: string[] }> {
  const output: string[] = []
  const color = COLORS[driver as keyof typeof COLORS] || ''

  const proc = spawn({
    cmd: [...playwright, `--project=animated-${driver}`],
    cwd: harness,
    env: {
      ...process.env,
      NODE_ENV: 'test',
      PORT,
      REUSE_SERVER: 'true',
      THESTRALUI_TEST_ANIMATION_DRIVER: driver,
      ...driverWorkers,
    },
    stdout: 'pipe',
    stderr: 'pipe',
  })

  // stream stdout with prefix
  const streamWithPrefix = async (
    stream: ReadableStream<Uint8Array>,
    isError = false
  ) => {
    const reader = stream.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (line.trim()) {
          const prefixed = isError
            ? `${color}[${driver}]${COLORS.reset} ${COLORS.red}${line}${COLORS.reset}`
            : `${color}[${driver}]${COLORS.reset} ${line}`
          console.log(prefixed)
          output.push(line)
        }
      }
    }

    // flush remaining buffer
    if (buffer.trim()) {
      output.push(buffer)
      console.log(`${color}[${driver}]${COLORS.reset} ${buffer}`)
    }
  }

  const stdoutDone = streamWithPrefix(proc.stdout)
  const stderrDone = streamWithPrefix(proc.stderr, true)

  const [code] = await Promise.all([proc.exited, stdoutDone, stderrDone])
  return { driver, code, output }
}

async function main() {
  // start a single shared webpack dev server
  console.log(
    `${COLORS.dim}Starting shared webpack dev server on port ${PORT}...${COLORS.reset}`
  )
  const server = startServer(PORT)

  try {
    await waitForServer(PORT)
    console.log(`${COLORS.green}Server ready on port ${PORT}${COLORS.reset}\n`)

    const restricted = process.env.VISUAL_REGRESSION_CHROMIUM_ONLY === '1'
    const projects = Object.keys(browserMatrixProjects())
    if (!restricted) projects.push('webkit')
    console.log(`Running behavior projects ${projects.join(', ')}`)
    const defaultCode = await runPlaywright(
      projects.map((name) => '--project=' + name),
      restricted ? { VISUAL_REGRESSION_BROWSER_GATE: '1' } : undefined
    )
    if (defaultCode !== 0) throw Error('Browser behavior tests failed')

    console.log(
      `\n${COLORS.dim}Running animated tests in parallel (${DRIVERS.join(', ')})...${COLORS.reset}\n`
    )

    // run all animated driver tests in parallel, all sharing the same server
    const results = await Promise.all(DRIVERS.map(runDriver))

    // summary
    console.log(`\n${COLORS.dim}${'─'.repeat(60)}${COLORS.reset}`)
    console.log('Summary:')

    let failed = false
    for (const { driver, code } of results) {
      const color = COLORS[driver as keyof typeof COLORS] || ''
      const status =
        code === 0
          ? `${COLORS.green}✓ passed${COLORS.reset}`
          : `${COLORS.red}✗ failed (exit ${code})${COLORS.reset}`
      console.log(`  ${color}${driver}${COLORS.reset}: ${status}`)
      if (code !== 0) failed = true
    }

    if (failed) throw Error('Animated driver tests failed')
    if (restricted) throw Error('PENDING-HOST-RUN: Firefox and WebKit')
    console.log(`\n${COLORS.green}All tests passed${COLORS.reset}`)
  } finally {
    // always clean up the server
    server.kill()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
