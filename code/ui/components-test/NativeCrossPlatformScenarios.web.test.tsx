import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { cleanup, fireEvent, isInaccessible, render } from '@testing-library/react'
import { join } from 'node:path'
import { afterAll, afterEach, test, vi } from 'vitest'
import {
  readScenarios,
  runScenario,
  type Target,
} from '../../../tests/support/scenarios/contract'
import * as fixtures from '../../../apps/harness/src/usecases/NativeCrossPlatformScenarios'

const config = createThestralUI(getDefaultThestralUIConfig())
class LayoutObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', LayoutObserver)
vi.stubGlobal('IntersectionObserver', LayoutObserver)
const originalScroll = HTMLElement.prototype.scrollIntoView
HTMLElement.prototype.scrollIntoView = () => {}
afterAll(() => {
  HTMLElement.prototype.scrollIntoView = originalScroll
})
afterAll(() => vi.unstubAllGlobals())
afterEach(cleanup)

for (const scenario of readScenarios(
  join(__dirname, '../../../tests/support/scenarios')
)) {
  test(scenario.id, async () => {
    const Fixture = fixtures[scenario.fixture as keyof typeof fixtures]
    const app = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Fixture />
      </ThestralUIProvider>
    )
    const get = async (target: Target) => {
      if (target.role !== 'text')
        return app.findByRole(target.role, { name: target.name })
      const matches = (await app.findAllByText(target.name, { exact: true })).filter(
        (n) => !isInaccessible(n)
      )
      if (matches.length !== 1)
        throw Error('expected one accessible text: ' + target.name)
      if (target.heading) {
        expect(await app.findByRole('heading', { name: target.name })).toBe(matches[0])
      }
      return matches[0]
    }
    await runScenario(
      scenario,
      async (target) => {
        const node = await get(target)
        const state = (key: string) =>
          node.hasAttribute('aria-' + key)
            ? node.getAttribute('aria-' + key) === 'true'
            : undefined
        return {
          visible: !isInaccessible(node),
          checked: state('checked'),
          selected: state('selected'),
          busy: state('busy'),
          disabled: node.hasAttribute('disabled') || state('disabled'),
        }
      },
      async (target) => {
        const node = await get(target)
        if (target.role === 'combobox') {
          fireEvent.keyDown(node, { key: 'Enter' })
          return
        }
        fireEvent.mouseDown(node)
        fireEvent.mouseUp(node)
        fireEvent.click(node)
      },
      async (a, b) =>
        !!(
          (await get(a)).compareDocumentPosition(await get(b)) &
          Node.DOCUMENT_POSITION_FOLLOWING
        )
    )
  })
}
