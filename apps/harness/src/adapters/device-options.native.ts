import { TurboModuleRegistry, type TurboModule } from 'react-native'
import { KeyboardController } from 'react-native-keyboard-controller'
import type { CreateThestralUIProps } from 'thestralui/styling'

interface ShareModule extends TurboModule {
  open: NonNullable<CreateThestralUIProps['shareImageFiles']>
}

// The ordinary harness build does not link the optional Android share module.
export const deviceOptions = {
  afterKeyboardDismiss: () => KeyboardController.dismiss(),
  shareImageFiles(options) {
    const share = TurboModuleRegistry.get<ShareModule>('RNShare')
    if (!share)
      throw new Error('Link react-native-share in this build to share image files.')
    return share.open(options)
  },
} satisfies Pick<CreateThestralUIProps, 'afterKeyboardDismiss' | 'shareImageFiles'>
