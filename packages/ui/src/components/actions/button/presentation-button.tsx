import {
  minimumControlSize,
  presentationCorners,
} from '../../overlays/presentation/presentation-metrics'
import { ButtonFrame } from './index'
import { isAndroid } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'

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
