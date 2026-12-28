import '@thestralui/core/reset.css'
import config from './thestralui.config'

import React, { useState } from 'react'
import { Separator, Theme, ThestralUIProvider, XStack, YStack } from 'thestralui'
import { useCases } from './usecases/index.web'

// Some compiler regression fixtures emit the classic JSX runtime.
globalThis['React'] = React

export default function App() {
  const params = new URLSearchParams(window.location.search)
  const name = params.get('test')
  const Fixture = name && Object.hasOwn(useCases, name) ? useCases[name] : undefined
  const [theme, setTheme] = useState<'light' | 'dark'>(
    params.get('theme') === 'dark' ? 'dark' : 'light'
  )
  const nextTheme = theme === 'light' ? 'dark' : 'light'
  const screenshot = params.has('screenshot')
  const alignment = name?.endsWith('Fixture')
    ? ({ items: 'center', justify: 'center' } as const)
    : {}
  const content = Fixture ? (
    <Fixture />
  ) : (
    <p>{name ? 'Unknown test case: ' + name : 'Choose a test case with ?test=.'}</p>
  )

  return (
    <ThestralUIProvider config={config} defaultTheme={theme}>
      <style>
        {
          '#root { height: 100vh; width: 100%; } .theme-switch:focus-visible { outline: 3px solid currentColor; outline-offset: 3px; }'
        }
      </style>
      {screenshot && (
        <style>{'html, body, #root { background-color: transparent !important; }'}</style>
      )}
      <style>
        {
          'html, body, #root { height: 100vh; width: 100%; display: flex; align-items: center; justify-content: center; }'
        }
      </style>
      <Theme name={screenshot ? 'blue' : undefined}>
        <XStack width="100%" height="100%" position="absolute" inset={0}>
          <YStack
            data-test-app-case={Fixture ? name : undefined}
            flex={1}
            height="100%"
            {...alignment}
          >
            {content}
          </YStack>
          {params.has('splitView') && (
            <>
              <Separator vertical />
              <Theme name="dark">
                <YStack
                  flex={1}
                  bg={screenshot ? 'transparent' : 'background'}
                  {...alignment}
                >
                  {content}
                </YStack>
              </Theme>
            </>
          )}
        </XStack>
      </Theme>
      {!screenshot && (
        <button
          className="theme-switch"
          type="button"
          aria-label={`Switch to ${nextTheme} theme`}
          onClick={() => setTheme(nextTheme)}
          style={{
            position: 'fixed',
            bottom: 30,
            left: 20,
            fontSize: 30,
            background: 'transparent',
            border: 0,
          }}
        >
          🌗
        </button>
      )}
    </ThestralUIProvider>
  )
}
