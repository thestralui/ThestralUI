import { TurboModuleRegistry, type TurboModule } from 'react-native'
import type { CreateThestralUIProps } from 'thestralui/styling'

export const motionHost = undefined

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
