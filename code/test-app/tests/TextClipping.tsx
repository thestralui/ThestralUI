import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, Text, ThestralUIProvider } from '@thestralui/core'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'

const config = createThestralUI(getDefaultThestralUIConfig())
const host = document.createElement('div')
document.body.append(host)
const root = createRoot(host)

export function mount() {
  const metrics = { width: 156, fontSize: 16, lineHeight: 1.375 }
  const caption = 'First street, next avenue, market square and the gardens'
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <div>
          <Text {...metrics} id="ellipsis" ellipsis>
            {caption}
          </Text>
        </div>
        <div>
          <Text {...metrics} id="single" numberOfLines={1}>
            {caption}
          </Text>
        </div>
        <div>
          <Text {...metrics} id="both" numberOfLines={2} ellipsis>
            {caption}
          </Text>
        </div>
        <div>
          <Text {...metrics} id="reversed" ellipsis numberOfLines={2}>
            {caption}
          </Text>
        </div>
        <button type="button" id="before">
          Start
        </button>
        <Text {...metrics} numberOfLines={2} id="clamp">
          <a id="visible" href="#one">
            Read
          </a>{' '}
          the instructions before posting any updates. Please also read the terms.{' '}
          <a id="clipped" href="#two">
            Terms
          </a>
        </Text>
        <button type="button" id="after">
          Continue
        </button>
      </ThestralUIProvider>
    )
  )
}
