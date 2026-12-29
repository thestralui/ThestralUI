import { matchMedia } from './media/index'
import { setupMatchMedia } from './styling/index'

import { createMediaSetup } from '@thestralui/native/environment/setup-media'

export const setupMedia = createMediaSetup(setupMatchMedia, matchMedia)
