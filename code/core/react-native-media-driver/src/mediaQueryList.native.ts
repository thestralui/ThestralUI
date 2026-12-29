import { getNativeCapabilities } from '@thestralui/web'
import * as native from 'react-native'
import { createMediaQueries } from './nativeMedia'

const Query: ReturnType<typeof createMediaQueries> = createMediaQueries(
  native,
  () => getNativeCapabilities().modules.ThestralBehaviours
)
export class NativeMediaQueryList extends Query {}
