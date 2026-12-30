import * as motion from '@thestralui/motion'
import { animationsMotion, setupMotion } from 'thestralui/animations/motion'
import { defaultConfig } from 'thestralui/presets/v6'
import { useState } from 'react'
import {
  createThestralUI,
  ThestralUIProvider,
  Tooltip,
  useDidFinishSSR,
  View,
} from 'thestralui'

setupMotion(motion)

export const config = createThestralUI({
  ...defaultConfig,
  animations: { default: animationsMotion, css: defaultConfig.animations },
})

function Drivers() {
  const [active, setActive] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setActive(!active)}>
        Change opacity
      </button>
      {(['css', 'default'] as const).map((driver) => (
        <View
          key={driver}
          testID={driver}
          animatedBy={driver}
          transition="quick"
          width={120}
          height={40}
          x={50}
          y={20}
          scale={1.1}
          rotate="5deg"
          opacity={active ? 0.5 : 1}
        />
      ))}
    </>
  )
}

function Motion() {
  return (
    <>
      <View
        testID="steady"
        width={120}
        height={40}
        borderRadius={1000}
        backgroundColor="red"
        transition="quick"
      />
      <View
        testID="enter"
        opacity="1 enter:0"
        width={120}
        height={40}
        borderRadius={1000}
        backgroundColor="green"
        transition="500ms"
      />
    </>
  )
}

function Tooltips({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) => (
    <Tooltip key={index} delay={0} restMs={0}>
      <Tooltip.Trigger asChild>
        <button type="button">Action {index + 1}</button>
      </Tooltip.Trigger>
      <Tooltip.Content>
        <span>Hint {index + 1}</span>
      </Tooltip.Content>
    </Tooltip>
  ))
}

export function App({ path }: { path: string }) {
  const ready = useDidFinishSSR()
  const [theme, setTheme] = useState<'light' | 'dark'>(
    path === '/dark' ? 'dark' : 'light'
  )
  return (
    <ThestralUIProvider
      config={config}
      defaultTheme={theme}
      isSubtreeRoot
      disableInjectCSS
    >
      <main id="fixture" aria-busy={!ready}>
        {path === '/drivers' ? (
          <Drivers />
        ) : path === '/motion' ? (
          <Motion />
        ) : path === '/tooltip' || path === '/tooltips' ? (
          <Tooltips count={path === '/tooltip' ? 1 : 100} />
        ) : (
          <>
            <button
              type="button"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              Toggle theme
            </button>
            <View
              testID="swatch"
              width={100}
              height={100}
              backgroundColor="background"
              boxShadow="0 2px 4px red light:0 4px 8px color-5"
            />
          </>
        )}
      </main>
    </ThestralUIProvider>
  )
}
