import { getNativeCapabilities } from '../styling/index'
import { nativeHost as native } from '@thestralui/native/rendering/primitives.native'
import { createMediaQueries } from '@thestralui/native/environment/media'

const Query: ReturnType<typeof createMediaQueries> = createMediaQueries(
  native,
  () => getNativeCapabilities().modules.ThestralBehaviours
)
export class NativeMediaQueryList extends Query {}
