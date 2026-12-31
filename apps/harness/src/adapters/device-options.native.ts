import { TurboModuleRegistry, type TurboModule } from 'react-native'
import type { CreateThestralUIProps } from 'thestralui/styling'

export const motionHost = undefined

// Select the fixture's app-wide design before the first component mounts.
// The compiler can also load this file in Node without a running application.
function designFixtureSettings() {
  if (typeof navigator === 'undefined' || navigator.product !== 'ReactNative') return {}
  const { LaunchArguments } =
    require('react-native-launch-arguments') as typeof import('react-native-launch-arguments')
  const { directUseCase, nativeDesignPlatform } = LaunchArguments.value()
  if (directUseCase !== 'PlatformDesignCase') return {}
  const { setupSameStyleGlass } =
    require('thestralui/glass/same-style') as typeof import('thestralui/glass/same-style')
  setupSameStyleGlass()
  const design =
    nativeDesignPlatform === 'android'
      ? ({ ios: 'same-style', android: 'native' } as const)
      : ({ ios: 'native', android: 'same-style' } as const)
  return { design }
}

export const deviceSettings = designFixtureSettings()

interface ShareModule extends TurboModule {
  open: NonNullable<CreateThestralUIProps['shareImageFiles']>
}

// The ordinary harness build does not link the optional Android share module.
export const deviceOptions = {
  afterKeyboardDismiss() {
    // The compiler evaluates the config in Node, before any native host exists.
    const { KeyboardController } =
      require('react-native-keyboard-controller') as typeof import('react-native-keyboard-controller')
    return KeyboardController.dismiss()
  },
  shareImageFiles(options) {
    const share = TurboModuleRegistry.get<ShareModule>('RNShare')
    if (!share)
      throw new Error('Link react-native-share in this build to share image files.')
    return share.open(options)
  },
} satisfies Pick<CreateThestralUIProps, 'afterKeyboardDismiss' | 'shareImageFiles'>
