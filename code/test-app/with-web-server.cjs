const { spawn } = require('node:child_process')
const { once } = require('node:events')
const webpack = require('webpack')
const WebpackDevServer = require('webpack-dev-server')

async function main() {
  const cwd = process.cwd()
  const env = { ...process.env }
  process.chdir(__dirname)
  // Match start:web without changing the environment of the browser test runner.
  process.env.DISABLE_EXTRACTION = 'true'
  process.env.NODE_ENV = 'development'
  const config = require('./webpack.config')
  const compiler = webpack(config)
  const server = new WebpackDevServer(
    { ...config.devServer, host: '127.0.0.1', port: 0, setupExitSignals: false },
    compiler
  )
  let child
  let interrupted = false
  function stop() {
    interrupted = true
    if (child?.pid) {
      try {
        process.kill(-child.pid, 'SIGTERM')
      } catch (error) {
        if (error.code !== 'ESRCH') throw error
      }
    }
  }
  process.once('SIGTERM', stop)
  process.once('SIGINT', stop)
  try {
    await server.start()
    server.server.once('close', stop)
    const origin = 'http://127.0.0.1:' + server.server.address().port
    const page = await fetch(origin, {
      signal: AbortSignal.timeout(120_000),
    })
    if (!page.ok || !(await page.text()).includes('id="root"'))
      throw Error('The test-integrity test app did not serve its root page')
    if (!interrupted) {
      const [command, ...args] = process.argv.slice(2)
      child = spawn(command, args, {
        cwd,
        env: { ...env, TEST_INTEGRITY_TEST_APP_ORIGIN: origin },
        detached: true,
        stdio: 'inherit',
      })
      const [status] = await once(child, 'close')
      process.exitCode = status ?? 1
    }
    if (interrupted) process.exitCode = 1
  } finally {
    stop()
    await server.stop()
    await new Promise((resolve, reject) => {
      compiler.close((error) => (error ? reject(error) : resolve()))
    })
  }
}

main().then(
  () => process.exit(process.exitCode || 0),
  (error) => {
    console.error(error)
    process.exit(1)
  }
)
