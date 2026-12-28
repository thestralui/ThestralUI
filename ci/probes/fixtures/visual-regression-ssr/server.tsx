import assert from 'node:assert/strict'
import { PassThrough } from 'node:stream'
import React from 'react'
import { renderToPipeableStream } from 'react-dom/server'
import { Page, requests } from './fields'

function start(request: (typeof requests)[number]) {
  const blocked = Promise.withResolvers<void>()
  const shell = Promise.withResolvers<void>()
  const finished = Promise.withResolvers<string>()
  let released = false
  let html = ''
  const output = new PassThrough()
  output.setEncoding('utf8')
  output.on('data', (chunk) => {
    html += chunk
    if (html.includes('data-loading')) shell.resolve()
  })
  output.on('end', () => finished.resolve(html))
  const wait = () => {
    if (!released) throw blocked.promise
  }
  const stream = renderToPipeableStream(<Page request={request} wait={wait} />, {
    identifierPrefix: request.locale,
    onShellReady: () => stream.pipe(output),
    onError(error) {
      shell.reject(error)
      finished.reject(error)
    },
  })
  return {
    shell: shell.promise,
    html: () => html,
    async finish() {
      released = true
      blocked.resolve()
      return finished.promise
    },
  }
}

async function main() {
  const [first, second] = requests.map(start)
  await Promise.all([first.shell, second.shell])
  for (const [i, stream] of [first, second].entries()) {
    assert.ok(stream.html().includes(requests[i].label), 'localized streaming shell')
    assert.ok(!stream.html().includes('<input'), 'shell flushed before delayed field')
  }
  const secondHTML = await second.finish()
  assert.ok(!first.html().includes('<input'), 'requests overlapped')
  const firstHTML = await first.finish()
  process.stdout.write(JSON.stringify([firstHTML, secondHTML]))
}

void main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
