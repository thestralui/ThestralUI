import { by, device, element, waitFor } from 'detox'
import { runAdb, withSync } from './detox'

async function cancelAndroidPicker() {
  // The system picker owns the focused window. Espresso waits for the app
  // to resume, so send Back to the picker while the opening tap is in flight.
  const deadline = Date.now() + 15000
  while (Date.now() < deadline) {
    const windows = runAdb('shell', 'dumpsys', 'window')
    if (/mCurrentFocus=.*(?:documentsui|photopicker|providers\.media)/i.test(windows)) {
      runAdb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
      return
    }
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 200)
    })
  }
  throw new Error('The system picker did not take focus')
}

export async function checkPicker(trigger: Detox.NativeElement, result: string) {
  const open = () => trigger.tap()
  if (device.getPlatform() === 'ios') {
    await withSync(open)
    // Files and Photos present a separate system scene. Its controls aren't
    // visible to the in-app matcher, but the presenting view and status are.
    await waitFor(element(by.type('_UISceneHostingView')))
      .toBeVisible()
      .withTimeout(15000)
    await waitFor(element(by.text('Loading')))
      .toExist()
      .withTimeout(5000)
    return
  }
  await Promise.all([withSync(open), cancelAndroidPicker()])
  await waitFor(element(by.id(result)))
    .toHaveText('Cancelled')
    .withTimeout(10000)
}
