import { build, serve } from 'bun'
import { renderToString } from 'react-dom/server'
import { App, config } from './App'

const bundle = await build({
  entrypoints: ['./client.tsx'],
  target: 'browser',
  minify: true,
  define: {
    'process.env.NODE_ENV': '"production"',
    'process.env': '{}',
    __DEV__: 'false',
  },
})
if (!bundle.success)
  throw new AggregateError(bundle.logs, 'Hydration client build failed')

const server = serve({
  hostname: '127.0.0.1',
  port: 0,
  development: false,
  fetch(request) {
    const path = new URL(request.url).pathname
    if (path === '/client.js') return new Response(bundle.outputs[0])
    if (path === '/favicon.ico') return new Response(null, { status: 204 })
    const body = renderToString(<App path={path} />)
    return new Response(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${config.getCSS()}</style></head><body><div id="root">${body}</div><script type="module" src="/client.js"></script></body></html>`,
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    )
  },
})
console.log(`Hydration server on port ${server.port}`)
