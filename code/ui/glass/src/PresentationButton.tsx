import { minimumControlSize, presentationCorners } from './presentationMetrics'
import { ButtonFrame } from '@thestralui/button'
import { isAndroid, styled } from '@thestralui/core'

export const PresentationButton = styled(ButtonFrame, {
  minHeight: minimumControlSize,
  minWidth: isAndroid ? minimumControlSize : undefined,
  borderWidth: 0,
  borderRadius: presentationCorners.button,
  backgroundColor: 'background hover:background-hover press:background-press',
  padding: 0,
  cursor: 'pointer',
  outlineWidth: isAndroid ? 'focus:2px' : 'focus-visible:2px',
  outlineStyle: isAndroid ? 'focus:solid' : 'focus-visible:solid',
  outlineColor: isAndroid ? 'focus:color' : 'focus-visible:outline-color',
  outlineOffset: isAndroid ? -2 : undefined,
})
