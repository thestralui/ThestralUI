import { composeEventHandlers } from '../../properties/index'
import { createPointerEvents } from '@thestralui/native/input/pointer-capture'

export const usePointerEvents = createPointerEvents(composeEventHandlers)
