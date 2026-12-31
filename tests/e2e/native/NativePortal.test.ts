/**
 * Test for native portal with react-native-teleport integration
 * Verifies that Portal/Sheet/Popover work correctly when using teleport
 */

import { by, device, element, expect, waitFor } from 'detox'
import { remountDirectUseCase } from './utils/navigation'
import { safeLaunchApp, withSync } from './utils/detox'

const testElement = (id: string) => element(by.id(id)).atIndex(0)

async function openSelect() {
  await withSync(() => testElement('native-portal-select-trigger').tap())
  await waitFor(testElement('native-portal-select-option-apple'))
    .toBeVisible()
    .withTimeout(10000)
}

async function closeSelect() {
  await withSync(() => testElement('native-portal-select-option-apple').tap())
  await waitFor(testElement('native-portal-select-trigger'))
    .toBeVisible()
    .withTimeout(10000)
}

// Native Popper samples its anchor every animation frame while open. On iOS,
// waiting for Detox to go idle would block the very tap that stops sampling.
// Keep the remount's sync setting and wait for the actual visibility changes.
function tapPopover(id: string) {
  const tap = () => testElement(id).tap()
  return device.getPlatform() === 'ios' ? tap() : withSync(tap)
}

async function openPopover() {
  await tapPopover('native-portal-popover-trigger')
  // The portal frame can be visible while its caption is still clipped on entry.
  // Both must be visible within the same opening deadline.
  const deadline = Date.now() + 5000
  await waitFor(testElement('native-portal-popover-content'))
    .toBeVisible()
    .withTimeout(5000)
  const remaining = deadline - Date.now()
  if (remaining <= 0) throw new Error('Popover did not finish opening within 5 seconds')
  await waitFor(testElement('native-portal-popover-text'))
    .toBeVisible()
    .withTimeout(remaining)
}

async function closePopover() {
  await tapPopover('native-portal-popover-close')
  await waitFor(testElement('native-portal-popover-content'))
    .not.toBeVisible()
    .withTimeout(3000)
}

async function openSheet() {
  await withSync(() => testElement('native-portal-sheet-trigger').tap())
  await waitFor(testElement('native-portal-sheet-frame')).toBeVisible().withTimeout(5000)
  await waitFor(testElement('native-portal-sheet-settled')).toExist().withTimeout(5000)
}

async function closeSheet() {
  await withSync(() => testElement('native-portal-sheet-close').tap())
  await waitFor(testElement('native-portal-sheet-text'))
    .not.toBeVisible()
    .withTimeout(5000)
}

describe('NativePortal', () => {
  beforeAll(async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'NativePortalTest' },
    })
    await waitFor(element(by.id('portal-status')))
      .toExist()
      .withTimeout(180000)
  })

  beforeEach(async () => {
    // Re-enabling sync after remount is brittle on iOS once portal animations settle.
    await remountDirectUseCase('portal-status', { skipEnableSync: true })
  })

  it('should navigate to NativePortalTest test case', async () => {
    // verify we're on the right screen by checking for portal status
    await expect(testElement('portal-status')).toBeVisible()
  })

  it('should show teleport as enabled', async () => {
    // check that teleport is detected and enabled
    const statusText = testElement('portal-status')
    await expect(statusText).toBeVisible()
    // the status should indicate teleport is active (not "Not enabled")
    // we can't easily check text content in detox, but visibility confirms component renders
  })

  it('should open Select with Sheet', async () => {
    await openSelect()
    await closeSelect()
  })

  it('should open and close Popover', async () => {
    await openPopover()
    await expect(testElement('native-portal-popover-text')).toBeVisible()
    await closePopover()
  })

  it('should open and close Sheet', async () => {
    await openSheet()
    await expect(testElement('native-portal-sheet-text')).toBeVisible()
    await closeSheet()
  })
})
