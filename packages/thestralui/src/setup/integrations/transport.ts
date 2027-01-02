import { bindTransport } from '@thestralui/ui/runtime/ports/transport'
import { frames } from '@thestralui/web/environment/frames'
import { BrowserAudio, BrowserVideo } from '@thestralui/web/rendering/transport'

export function withTransport<T>(component: T): T {
  bindTransport({ ...frames, audio: BrowserAudio, video: BrowserVideo })
  return component
}
