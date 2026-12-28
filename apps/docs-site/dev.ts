import { watch } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { buildSite } from './build'

const port = Number(process.env.PORT || 19650)
if (!Number.isInteger(port) || port < 19650 || port > 19699)
  throw Error('Use a port between 19650 and 19699.')
const cache = join(import.meta.dir, '.thestralui')
let output = join(cache, `dev-${port}-a`)
let nextOutput = join(cache, `dev-${port}-b`)
await buildSite(output)
const server = Bun.serve({
  port,
  hostname: '127.0.0.1',
  async fetch(request) {
    const path = resolve(output, '.' + decodeURIComponent(new URL(request.url).pathname))
    if (path !== output && !path.startsWith(output + sep))
      return new Response('Not found', { status: 404 })
    const file = Bun.file(
      path.endsWith('.js') || path.endsWith('.css') || path.endsWith('.html')
        ? path
        : join(path, 'index.html')
    )
    if (!(await file.exists())) return new Response('Not found', { status: 404 })
    return new Response(request.method === 'HEAD' ? null : file, {
      headers: { 'Content-Type': file.type },
    })
  },
})
console.info(`Documentation available at ${server.url}`)

let timer: ReturnType<typeof setTimeout>
let pending = false
let building = false
async function rebuild() {
  pending = true
  if (building) return
  building = true
  while (pending) {
    pending = false
    try {
      // Serve the previous build until the complete replacement is ready.
      await buildSite(nextOutput)
      const previousOutput = output
      output = nextOutput
      nextOutput = previousOutput
    } catch (error) {
      console.error(error)
    }
  }
  building = false
}

function onContentChange(_: string, name: string | null) {
  if (!name || /^(dist|\.thestralui|node_modules|\.turbo|test-results)(\/|$)/.test(name))
    return
  clearTimeout(timer)
  timer = setTimeout(rebuild, 200)
}

for (const folder of [
  import.meta.dir,
  join(import.meta.dir, '../../docs/reference'),
  join(import.meta.dir, '../../docs/components'),
]) {
  watch(folder, { recursive: true }, onContentChange)
}
