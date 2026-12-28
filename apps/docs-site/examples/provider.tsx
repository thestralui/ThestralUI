import { Configuration, Text, useConfiguration } from 'thestralui'

export const summary =
  'Scope a rendering preference to a single branch of the component tree.'
export const variants =
  'Configuration can override disableSSR or the animation driver for its descendants.'
export const accessibility =
  'Keep important navigation and instructions available during loading. Limit client-dependent content to the section that requires it.'

function RenderingMode() {
  const config = useConfiguration()
  return (
    <Text>
      {config.disableSSR ? 'Client rendering enabled' : 'Server rendering enabled'}
    </Text>
  )
}

export default function Example() {
  return (
    <Configuration disableSSR>
      <RenderingMode />
    </Configuration>
  )
}
