import { by, device, element, expect, waitFor } from 'detox'
import { runAdb, safeLaunchApp } from './utils/detox'
import { remountDirectUseCase } from './utils/navigation'

const part = (name: string) => element(by.id(`sheet-keyboard-drag-${name}`))
const imeSetting = 'show_ime_with_hard_keyboard'

async function openSheet() {
  await part('trigger').tap()
  await waitFor(part('frame')).toBeVisible().withTimeout(3000)
  await waitFor(part('settled-y')).toBeVisible().withTimeout(3000)
}

async function showKeyboard() {
  const restingY = await readText('settled-y')
  await part('input').tap()
  await waitFor(part('input')).toBeFocused().withTimeout(3000)
  await waitFor(part('kb-visible')).toHaveText('Keyboard: visible').withTimeout(3000)
  await waitFor(part('settled-y')).not.toHaveText(restingY).withTimeout(3000)
  return restingY
}

async function dismissKeyboard() {
  await part('dismiss-kb').tap()
  await waitFor(part('kb-visible')).toHaveText('Keyboard: hidden').withTimeout(3000)
}

async function readText(name: string) {
  const attributes = await part(name).getAttributes()
  if (!('text' in attributes) || typeof attributes.text !== 'string') {
    throw new Error(`Missing text on ${name}: ${JSON.stringify(attributes)}`)
  }
  return attributes.text
}

async function handleY() {
  const attributes = await part('handle').getAttributes()
  if (!('frame' in attributes)) {
    throw new Error(`Missing sheet handle frame: ${JSON.stringify(attributes)}`)
  }
  return attributes.frame.y
}

describe('SheetKeyboardDrag - Keyboard + Sheet Integration', () => {
  let originalImeSetting: string | undefined

  beforeAll(async () => {
    if (device.getPlatform() === 'android') {
      originalImeSetting = runAdb('shell', 'settings', 'get', 'secure', imeSetting).trim()
      runAdb('shell', 'settings', 'put', 'secure', imeSetting, '1')
    }
    await safeLaunchApp({
      newInstance: true,
      launchArgs: {
        directUseCase: 'SheetKeyboardDragCase',
        disableKeyboardController: false,
      },
    })
    await waitFor(part('trigger')).toExist().withTimeout(180000)
  })

  afterAll(() => {
    if (originalImeSetting === 'null') {
      runAdb('shell', 'settings', 'delete', 'secure', imeSetting)
    } else if (originalImeSetting !== undefined) {
      runAdb('shell', 'settings', 'put', 'secure', imeSetting, originalImeSetting)
    }
  })

  beforeEach(async () => {
    // KeyboardProvider can keep Detox busy. The checks below synchronize to
    // the native IME notifications and the sheet's completed transitions.
    await remountDirectUseCase('sheet-keyboard-drag-trigger', { skipEnableSync: true })
  })

  it('should show status indicators', async () => {
    await expect(part('rngh-status')).toHaveText('RNGH: ✓')
    await expect(part('kbc-status')).toHaveText('KBC: ✓')
  })

  it('Case 1: open sheet and verify initial state', async () => {
    await openSheet()
    await expect(part('position')).toHaveText('Sheet position: 0')
    await expect(part('kb-visible')).toHaveText('Keyboard: hidden')
  })

  it('Case 2: tap input shows keyboard, sheet moves up', async () => {
    await openSheet()
    const initialY = await handleY()
    await showKeyboard()
    const raisedY = await handleY()
    if (!(raisedY < initialY)) {
      throw new Error(`Expected sheet to rise from ${initialY}, got ${raisedY}`)
    }
    const height = await readText('kb-height')
    const match = /^Keyboard height: (\d+(?:\.\d+)?)$/.exec(height)
    if (!match || Number(match[1]) <= 200) {
      throw new Error(`Expected keyboard height > 200, got ${height}`)
    }
    await dismissKeyboard()
  })

  it('Case 3: dismiss keyboard returns sheet to original position', async () => {
    await openSheet()
    const initialY = await handleY()
    const restingY = await showKeyboard()

    await dismissKeyboard()
    await waitFor(part('settled-y')).toHaveText(restingY).withTimeout(3000)
    await expect(part('position')).toHaveText('Sheet position: 0')
    const restoredY = await handleY()
    if (restoredY !== initialY) {
      throw new Error(`Expected sheet to return to ${initialY}, got ${restoredY}`)
    }
  })

  it('Case 4: drag sheet down while keyboard open dismisses keyboard first', async () => {
    await openSheet()
    await showKeyboard()

    if (device.getPlatform() === 'ios') {
      // Drag to a distinct view below the thin handle to cross the pan threshold.
      await part('handle').longPressAndDrag(
        100,
        0.5,
        0.5,
        part('input-2'),
        0.5,
        0.5,
        'slow',
        0
      )
    } else {
      // The raised handle can be inside Android's status-bar swipe region.
      // Start on the sheet title below it so the sheet owns the downward pan.
      await part('sheet-title').swipe('down', 'slow', 0.3, 0.5, 0.5)
    }

    await waitFor(part('kb-visible')).toHaveText('Keyboard: hidden').withTimeout(3000)
    await waitFor(part('handle')).toBeVisible().withTimeout(3000)
    await expect(part('input')).not.toBeFocused()
  })

  it('Case 5: switch between inputs keeps keyboard visible', async () => {
    await openSheet()
    await showKeyboard()

    await part('input-2').tap()
    await waitFor(part('input-2')).toBeFocused().withTimeout(3000)
    await expect(part('kb-visible')).toHaveText('Keyboard: visible')
    await dismissKeyboard()
  })

  it('Case 6: close sheet dismisses keyboard', async () => {
    await openSheet()
    await showKeyboard()

    await part('close').tap()
    await waitFor(part('frame')).not.toBeVisible().withTimeout(2000)
    await waitFor(part('kb-visible')).toHaveText('Keyboard: hidden').withTimeout(3000)
  })
})
