import { getNativeCapabilities } from '../styling/index'
import * as native from 'react-native'
import { createMediaQueries } from '@thestralui/native/environment/media'

const Query: ReturnType<typeof createMediaQueries> = createMediaQueries(
  native,
  () => getNativeCapabilities().modules.ThestralBehaviours
)
export class NativeMediaQueryList extends Query {}
