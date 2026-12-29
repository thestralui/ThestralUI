import { isAndroid } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'
import { nativeControlTarget } from '../../native-control-target'
import { SizableText } from '../../typography/text'

const breadcrumbMetrics = { actionInset: 14, separator: isAndroid ? 18 : 16 }

// A minimum height alone can leave the label at the top of its text host.
// Symmetric insets keep the baseline centred even when the font scales.
export const ActionText = styled(SizableText, {
  ...nativeControlTarget.minimumFrame,
  paddingVertical: breadcrumbMetrics.actionInset,
})
export const currentText = { fontWeight: isAndroid ? '500' : '600' } as const
export const separatorSize = breadcrumbMetrics.separator
