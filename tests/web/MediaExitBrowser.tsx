import { AnimatePresence } from '@thestralui/animate-presence'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, useMedia, View } from '@thestralui/core'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
export const phases: string[] = []

function Panel() {
  const { sm } = useMedia()
  return (
    <View
      id="panel"
      data-compact={String(sm)}
      width={180}
      height={90}
      opacity="1 exit:0"
      {...(sm ? { y: '0px exit:36px' as const } : {})}
      transition="1400ms linear"
      onTransition={(event) => {
        if (event.cause === 'exit') phases.push(event.phase)
      }}
    />
  )
}

export function render(visible: boolean) {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <AnimatePresence initial={false} onExitComplete={() => phases.push('removed')}>
          {visible && <Panel key="panel" />}
        </AnimatePresence>
      </ThestralUIProvider>
    )
  )
}
