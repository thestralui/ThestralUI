import { by, device, element, waitFor } from 'detox'
import { runAdb, safeLaunchApp, withSync } from './utils/detox'
import { readDeviceHierarchy } from './utils/nativeCrossPlatformHierarchy'
import { remountDirectUseCase } from './utils/navigation'

async function selectAction(label: string) {
  if (device.getPlatform() === 'ios') {
    // UIKit gives both the menu cell and its label the same accessible name.
    // Only the label renders the action text.
    const action = element(by.text(label))
    await waitFor(action).toBeVisible().withTimeout(10000)
    await withSync(() => action.tap())
    await waitFor(action).not.toBeVisible().withTimeout(10000)
    return
  }
  // Compose renders the popup in another window, outside the Espresso root.
  const deadline = Date.now() + 10000
  do {
    const action = readDeviceHierarchy().find(
      (node) => node.text === label || node['content-desc'] === label
    )
    const bounds = String(action?.bounds).match(/^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$/)
    if (bounds) {
      const [, left, top, right, bottom] = bounds.map(Number)
      runAdb(
        'shell',
        'input',
        'tap',
        String((left + right) / 2),
        String((top + bottom) / 2)
      )
      return
    }
  } while (Date.now() < deadline)
  throw new Error(`No native menu action named ${label}`)
}

describe('Native controlled menus', () => {
  beforeAll(async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'NativeMenuControlledCase' },
    })
    await waitFor(element(by.id('controlled-menu-result')))
      .toExist()
      .withTimeout(180000)
  })

  beforeEach(async () => {
    await remountDirectUseCase('controlled-menu-result', { skipEnableSync: true })
    await waitFor(element(by.id('controlled-menu-result')))
      .toHaveText('None')
      .withTimeout(10000)
  })

  for (const [name, action, result] of [
    ['menu', 'Details', 'Menu selected'],
    ['context', 'Preferences', 'Context selected'],
  ]) {
    it(`opens the ${name} from a separate control and dismisses after selection`, async () => {
      await withSync(() => element(by.id(`present-${name}`)).tap())
      await selectAction(action)
      await waitFor(element(by.id('controlled-menu-result')))
        .toHaveText(result)
        .withTimeout(10000)
    })
  }
})
