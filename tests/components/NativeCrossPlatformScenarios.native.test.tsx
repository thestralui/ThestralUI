import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI, isIos } from '@thestralui/core'
import { PortalProvider } from '@thestralui/portal'
import { cleanup, fireEvent, render, within } from '@testing-library/react-native'
import { join } from 'node:path'
import type { ReactTestInstance } from 'react-test-renderer'
import { Dialog } from 'thestralui'
import { afterAll, afterEach, expect, test, vi } from 'vitest'
import {
  readScenarios,
  runScenario,
  type Target,
} from '../../../tests/support/scenarios/contract'
import * as fixtures from '../../../apps/harness/src/usecases/NativeCrossPlatformScenarios'

// The renderer has no hardware back dispatcher. A mounted Android modal
// subscribes to it even in scenarios that only inspect the accessibility tree.
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  BackHandler: {
    addEventListener(event: string) {
      expect(event).toBe('hardwareBackPress')
      return { remove() {} }
    },
  },
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))
// RNTL uses the CommonJS RN mock to check whether an ancestor's style hides its descendants.
const stylesheet = require('@thestralui/fake-react-native').StyleSheet
const originalFlatten = stylesheet.flatten
stylesheet.flatten = require('react-native-web/dist/cjs/exports/StyleSheet').flatten
afterAll(() => {
  stylesheet.flatten = originalFlatten
})
afterEach(cleanup)

function readingOrder(root: ReactTestInstance): ReactTestInstance[] {
  const ordered: ReactTestInstance[] = []
  function visit(node: ReactTestInstance) {
    if (typeof node.type === 'string') {
      if (
        node.props.accessibilityElementsHidden ||
        node.props.importantForAccessibility === 'no-hide-descendants'
      )
        return
      ordered.push(node)
      if (node.props.experimental_accessibilityOrder) {
        for (const id of node.props.experimental_accessibilityOrder) {
          const match = node.findAll(
            (child) => typeof child.type === 'string' && child.props.nativeID === id
          )
          if (match.length !== 1) throw Error('ambiguous nativeID ' + id)
          visit(match[0])
        }
        return
      }
    }
    for (const child of node.children) if (typeof child !== 'string') visit(child)
  }
  visit(root)
  return ordered
}

test('the disabled busy button keeps its testID and cancels activation', () => {
  const app = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <fixtures.NativeCrossPlatformButton />
    </ThestralUIProvider>
  )
  const sync = app.getByRole('button', {
    name: 'Sync workspace',
    busy: true,
    disabled: true,
  })
  expect(sync).toBe(app.getByTestId('native-cross-platform-sync'))
  // fireEvent.press also searches composite parents, including the author callback
  // that the disabled Button withheld from the native host.
  expect(sync.props.onResponderGrant).toBeUndefined()
  expect(sync.props.onPress).toBeUndefined()
  expect(app.queryByText('Saved once')).toBeNull()
})

test.each([true, false])(
  'native Dialog modal=%s labels its content with its rendered title',
  (modal) => {
    const app = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <PortalProvider shouldAddRootHost>
          <Dialog defaultOpen modal={modal}>
            <Dialog.Portal>
              <Dialog.Content>
                <Dialog.Title>Workspace details</Dialog.Title>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog>
        </PortalProvider>
      </ThestralUIProvider>
    )
    const content = app.UNSAFE_root.find(
      (node) => typeof node.type === 'string' && node.props.role === 'dialog'
    )
    const title = within(content).getByText('Workspace details')
    const titleId = title.props.nativeID ?? title.props.id
    expect(titleId).toBeTruthy()
    expect(content.props.accessibilityViewIsModal).toBe(modal)
    const labelledBy =
      content.props.accessibilityLabelledBy ?? content.props['aria-labelledby']
    expect([labelledBy].flat()).toEqual([titleId])
  }
)

for (const scenario of readScenarios(
  join(__dirname, '../../../tests/support/scenarios')
)) {
  test(scenario.id, async () => {
    const Fixture = fixtures[scenario.fixture as keyof typeof fixtures]
    const app = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <PortalProvider shouldAddRootHost>
          <Fixture />
        </PortalProvider>
      </ThestralUIProvider>
    )
    const get = (target: Target) => {
      if (target.role === 'text') return app.getByText(target.name, { exact: true })
      // VoiceOver exposes an adjustable control for a slider. RNTL queries
      // that native role verbatim, without mapping it to the web role.
      const role = target.role === 'slider' && isIos ? 'adjustable' : target.role
      const control = app.getByRole(role, { name: target.name })
      if (role === 'adjustable') {
        expect(control.props.accessible).toBe(true)
        expect(control.props.onAccessibilityAction).toBeTypeOf('function')
      }
      if (target.role === 'slider' && process.env.TEST_NATIVE_PLATFORM === 'android') {
        // Android maps the slider role directly to SeekBar. Adding the
        // legacy adjustable tag would reject a handled reader action.
        expect(control.props.accessible).toBe(true)
        expect(control.props.accessibilityRole).toBeUndefined()
        expect(control.props.accessibilityActions).toEqual([
          { name: 'increment' },
          { name: 'decrement' },
        ])
        expect(control.props.onAccessibilityAction).toBeTypeOf('function')
      }
      return control
    }
    await runScenario(
      scenario,
      async (target) => {
        const node = get(target)
        if (target.heading) {
          expect(app.getByRole('heading', { name: target.name })).toBe(node)
        }
        const { props } = node
        const state = props.accessibilityState
        return {
          visible: true,
          disabled: state?.disabled ?? props['aria-disabled'] ?? props.disabled,
          busy: state?.busy ?? props['aria-busy'],
          checked: state?.checked ?? props['aria-checked'],
          selected: state?.selected ?? props['aria-selected'],
        }
      },
      async (target) => {
        fireEvent.press(get(target))
      },
      async (first, second) => {
        const tree = readingOrder(app.UNSAFE_root)
        const a = tree.indexOf(get(first)),
          b = tree.indexOf(get(second))
        return a >= 0 && b > a
      }
    )
  })
}
