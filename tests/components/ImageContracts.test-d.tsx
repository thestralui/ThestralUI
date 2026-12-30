import { createRef, type ComponentProps, type SyntheticEvent } from 'react'
import type { ThestralUIElement } from 'thestralui/styling'
import { createImage, Image } from '@thestralui/ui/components/media/image/index'
import type {
  ImageErrorEvent,
  ImageLoadEvent,
} from '@thestralui/ui/styling/types/native/index'

const measured = createRef<ThestralUIElement>()
;<Image ref={measured} />
;<Image
  onLoad={(event: ImageLoadEvent) => event.nativeEvent.source.width}
  onError={(event: ImageErrorEvent) => event.nativeEvent.error}
/>
;<Image
  onLoad={(event: SyntheticEvent<HTMLImageElement>) => event.currentTarget.naturalWidth}
/>
Image.prefetch('/poster.png', (id: number) => Image.abortPrefetch(id))

const PosterComponent = (_props: {
  token: string
  source?: { uri: string; cacheKey: string } | string
  cachePolicy?: 'disk'
}) => null
const Poster: ReturnType<typeof createImage<typeof PosterComponent>> = createImage({
  Component: PosterComponent,
})
;<Poster token="secret" source={{ uri: 'photo', cacheKey: 'local' }} cachePolicy="disk" />
;<Poster token="secret" source="photo" />
type Assert<Value extends true> = Value
type AcceptsOmittedToken<T> = T extends (props: { src: string }) => unknown ? true : false
export type ImageBindings = [
  Assert<AcceptsOmittedToken<typeof Poster> extends false ? true : false>,
  Assert<ComponentProps<typeof Poster> extends { token: string } ? true : false>,
  Assert<'prefetch' extends keyof typeof Poster ? false : true>,
]
