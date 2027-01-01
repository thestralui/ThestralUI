import { by, device, element, waitFor } from 'detox'

export async function checkPicker(result: string) {
  if (device.getPlatform() === 'ios') {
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
  await device.pressBack()
  await waitFor(element(by.id(result)))
    .toHaveText('Cancelled')
    .withTimeout(10000)
}
