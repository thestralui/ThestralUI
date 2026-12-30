import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Avatar } from '@thestralui/ui/components/media/avatar/index'
import { createImage, Image } from '@thestralui/ui/components/media/image/index'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
export const photo =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="16"><rect width="32" height="16" fill="#157e8c"/></svg>'
  )
const bad = 'data:image/png;base64,Zg=='
export const events: string[] = []
export { Image }

export function configureProtectedImages() {
  const defaults = getDefaultThestralUIConfig('web')
  createThestralUI({
    ...defaults,
    settings: {
      ...defaults.settings,
      async loadImageWithHeaders(uri: string, headers: Record<string, string>) {
        const response = await fetch(uri, { headers })
        if (!response.ok) throw new Error(`Image request failed (${response.status})`)
        return response.blob()
      },
    },
  })
}

const Adapter = createImage({
  Component: ({
    loading,
    decoding,
    useMap,
    sizes,
  }: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <img
      alt="Preview"
      id="adapter"
      src={photo}
      loading={loading}
      decoding={decoding}
      useMap={useMap}
      sizes={sizes}
    />
  ),
})
export function show() {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, padding: 28 }}>
          <Image
            id="fit"
            src={photo}
            alt="Hills"
            width={48}
            height={40}
            resizeMode="contain"
          />
          <Image
            id="legacy"
            source={{ uri: photo }}
            alt="Lake"
            width={48}
            height={40}
            resizeMode="contain"
          />
          <Image id="inactive" src={photo} alt="Hidden" hidden width={48} height={40} />
          <Avatar size={64}>
            <Avatar.Image
              id="broken"
              src={bad}
              alt="Jamie"
              onError={() => events.push('error')}
              onLoadEnd={() => events.push('error-end')}
            />
            <Avatar.Fallback backgroundColor="lightgray">
              <span>JM</span>
            </Avatar.Fallback>
          </Avatar>
          <Image
            id="photo"
            alt="Choose"
            src={photo}
            width={12}
            height={12}
            aria-pressed
            onPress={() => events.push('press')}
            onLoad={() => events.push('load')}
            onLoadEnd={() => events.push('load-end')}
          />
          <Adapter
            src={photo}
            loading="lazy"
            decoding="async"
            sizes="40px"
            useMap="#preview"
          />
        </div>
        <Image id="asset" src={42} alt="Local asset" />
      </ThestralUIProvider>
    )
  )
}
