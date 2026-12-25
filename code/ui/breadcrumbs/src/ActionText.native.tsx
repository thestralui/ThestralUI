import { isAndroid, styled } from '@thestralui/core'
import { nativeControlTarget } from '@thestralui/helpers-thestralui'
import { SizableText } from '@thestralui/text'

// iOS lays text at the top of a minimum-height box. Equal insets center the
// line beside the overflow button and still let it grow with Dynamic Type.
export const ActionText = styled(SizableText, {
  ...nativeControlTarget.minimumFrame,
  ...(isAndroid ? { textAlignVertical: 'center' } : { paddingVertical: 14 }),
})
export const currentText = { fontWeight: isAndroid ? '500' : '600' } as const
export const separatorSize = isAndroid ? 18 : 16
