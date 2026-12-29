import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import * as Host from '../../../styling/ports/native-host'
import { createImage } from './create-image'
import type { ImageType } from './image.types'

import { bindImageRequests } from '../../../runtime/ports/device-image-requests'

export const Image = bindImageRequests(
  createImage({
    Component: Host.Image,
  }) as ImageType,
  Host.Image,
  () => getNativeCapabilities().modules.ThestralBehaviours
)
