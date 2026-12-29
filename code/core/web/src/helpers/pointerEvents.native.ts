import { composeEventHandlers } from '@thestralui/helpers'
import { createPointerEvents } from './pointerCapture'

export const usePointerEvents = createPointerEvents(composeEventHandlers)
