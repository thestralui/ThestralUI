import { by, device, element, waitFor } from 'detox'
import { assertNamedField } from '../../support/scenarios/hierarchy'
import { readDeviceHierarchy } from './utils/nativeCrossPlatformHierarchy'

it('the labelled workspace field owns input focus', async () => {
  await device.launchApp({
    newInstance: true,
    launchArgs: {
      directUseCase: 'NativeCrossPlatformField',
      disableKeyboardController: true,
      detoxEnableSynchronization: 0,
    },
  })
  const field = element(by.id('native-cross-platform-field'))
  await waitFor(field).toBeVisible().withTimeout(10000)
  await field.tap()
  await waitFor(field).toBeFocused().withTimeout(10000)
  assertNamedField(device.getPlatform(), readDeviceHierarchy())
})
