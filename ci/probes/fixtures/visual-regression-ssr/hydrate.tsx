import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import type { Root } from 'react-dom/client'
import type { Violation } from '../../../../repo/ci/lib/exceptions'

async function main() {
  const streams: string[] = JSON.parse(readFileSync(0, 'utf8'))
  // Parse React's actual streamed reveal instructions before attaching the client roots.
  const dom = new JSDOM(streams.map((s) => `<article>${s}</article>`).join(''), {
    pretendToBeVisual: true,
    runScripts: 'dangerously',
    url: 'http://localhost/',
  })
  const { window } = dom
  Object.assign(globalThis, {
    window,
    document: window.document,
    HTMLElement: window.HTMLElement,
    HTMLInputElement: window.HTMLInputElement,
    addEventListener: window.addEventListener.bind(window),
    removeEventListener: window.removeEventListener.bind(window),
    MutationObserver: window.MutationObserver,
    getComputedStyle: window.getComputedStyle,
    requestAnimationFrame: window.requestAnimationFrame,
    IS_REACT_ACT_ENVIRONMENT: true,
  })
  const { hydrateRoot } = await import('react-dom/client')
  const { Page, requests } = await import('./fields')
  const articles = [...window.document.querySelectorAll('article')]
  const roots: Root[] = []
  const errors: unknown[] = []
  const violations: Violation[] = []
  const logError = console.error
  console.error = (...args) => errors.push(args)
  assert.equal(articles.length, 2, 'two request roots')
  try {
    // React schedules reveal work against the display clock.
    await new Promise<void>((resolve, reject) => {
      if (!window.document.querySelector('[data-loading]')) return resolve()
      const observer = new window.MutationObserver(() => {
        if (!window.document.querySelector('[data-loading]')) {
          clearTimeout(timer)
          observer.disconnect()
          resolve()
        }
      })
      const timer = setTimeout(
        () => reject(Error('stream did not reveal both fields')),
        5000
      )
      observer.observe(window.document.body, { childList: true, subtree: true })
    })
    const controls = articles.map((article, i) => {
      const request = requests[i]
      const section = article.querySelector('section')!
      assert.equal(section.lang, request.locale, 'server locale')
      assert.equal(section.dataset.theme, request.theme, 'server theme')
      assert.equal(
        section.querySelector('label')?.textContent,
        request.label,
        'server label'
      )
      assert.ok(!article.textContent?.includes(requests[1 - i].label), 'foreign locale')
      if (section.dataset.color !== request.color) {
        violations.push({
          path: 'packages/ui/src/styling/theme/useThemeState.ts',
          rule: 'ssr-config-isolation',
          snippet: `${request.locale} ${request.theme}: expected ${request.color}, received ${section.dataset.color}`,
        })
      }
      const input = section.querySelector('input')!
      assert.equal(
        section.querySelector('label')?.htmlFor,
        input.id,
        'server label association'
      )
      return input
    })
    const ids = articles.flatMap((a) => [...a.querySelectorAll('[id]')].map((n) => n.id))
    assert.ok(ids.length >= 4, 'expected generated control and label IDs')
    assert.equal(new Set(ids).size, ids.length, 'unique server IDs')
    controls[0].value = 'draft'
    for (const index of [1, 0]) {
      const article = articles[index]
      const request = requests[index]
      await act(async () => {
        roots.push(
          hydrateRoot(article, <Page request={request} />, {
            identifierPrefix: request.locale,
            onRecoverableError: (error) => errors.push(error),
          })
        )
      })
      assert.equal(
        article.querySelector('input'),
        controls[index],
        'hydration replaced the input'
      )
    }
    assert.deepEqual(
      articles.flatMap((a) => [...a.querySelectorAll('[id]')].map((n) => n.id)),
      ids,
      'stable IDs after hydration'
    )
    assert.deepEqual(errors, [], 'hydration errors')
    assert.equal(controls[0].value, 'draft', 'pre-hydration edit')
    assert.equal(controls[1].value, '', 'cross-request edit')
    await act(async () => articles[0].querySelector('button')!.click())
    assert.equal(
      articles[0].querySelector('output')?.textContent,
      'draft',
      'hydrated field ref'
    )
    assert.equal(
      articles[1].querySelector('output')?.textContent,
      '',
      'cross-request ref'
    )
    process.stdout.write(JSON.stringify(violations))
  } finally {
    await act(async () => roots.forEach((root) => root.unmount()))
    console.error = logError
    window.close()
  }
}
void main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
