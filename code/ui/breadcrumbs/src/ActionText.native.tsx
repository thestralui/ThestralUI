import { isAndroid, styled } from '@thestralui/core'
import { nativeControlTarget } from '@thestralui/helpers-thestralui'
import { SizableText } from '@thestralui/text'

// A minimum height alone can leave the label at the top of its text host.
// Symmetric insets keep the baseline centred even when the font scales.
export const ActionText = styled(SizableText, {
  ...nativeControlTarget.minimumFrame,
  paddingVertical: 14,
})
export const currentText = { fontWeight: isAndroid ? '500' : '600' } as const
export const separatorSize = isAndroid ? 18 : 16
