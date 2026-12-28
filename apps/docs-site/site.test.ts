import { expect, test } from 'bun:test'
import { checkExamples } from './catalog'
import { checkLinks } from './links'

test('a contract requires its matching example file', () => {
  expect(() => checkExamples(['button', 'tabs'], ['button'])).toThrow('Missing [tabs]')
})

test('static links resolve relative URLs, directory indexes, assets and fragments', () => {
  const pages = new Map([
    [
      '/docs/',
      '<a href="../components/button?theme=light#usage">Button</a><a href="/docs/index.html">Index</a>',
    ],
    [
      '/components/button/',
      '<section id="usage"><script src="/assets/button.js"></script></section>',
    ],
  ])
  checkLinks(pages, new Set(['/assets/button.js']))
  pages.set(
    '/docs/',
    '<a href="../components/button/#usgae">Usage</a><a href="/missing">Missing</a>'
  )
  expect(() => checkLinks(pages, new Set())).toThrow(/usgae/)
  expect(() => checkLinks(pages, new Set())).toThrow(/missing/)
  expect(() => checkLinks(pages, new Set())).toThrow(/assets\/button.js/)
})

test('the build checks destinations embedded in client-rendered examples', () => {
  const pages = new Map([['/components/anchor/', '<main id="usage"></main>']])
  expect(() =>
    checkLinks(pages, new Set(), [{ from: '/components/anchor/', value: '/gone/' }])
  ).toThrow('/gone/')
})
