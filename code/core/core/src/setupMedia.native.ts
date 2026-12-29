import { matchMedia } from '@thestralui/react-native-media-driver'
import { setupMatchMedia } from '@thestralui/web'

import { createMediaSetup } from './registerMedia'

export const setupMedia = createMediaSetup(setupMatchMedia, matchMedia)
