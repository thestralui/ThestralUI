import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { defaultConfig } from 'thestralui/presets/v6'
import { PageIndicator, SystemDatePicker, SystemPicker } from 'thestralui/glass/native'

const config = createThestralUI({
  ...defaultConfig,
  themes: {
    light: {
      ...defaultConfig.themes.light,
      background: '#f8f4ec',
      color: '#152943',
      'accent-background': '#155942',
      'accent-color': '#f6fff8',
    },
    dark: {
      ...defaultConfig.themes.dark,
      background: '#14263d',
      color: '#f1f7ff',
      'accent-background': '#83e8ba',
      'accent-color': '#0a3024',
    },
  },
})

const root = createRoot(document.body.appendChild(document.createElement('div')))
export function render(scheme: 'light' | 'dark', large = false) {
  document.documentElement.lang = 'en-US'
  document.documentElement.style.fontSize = large ? '150%' : '100%'
  document.body.style.margin = '0'
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config} defaultTheme={scheme}>
        <main
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0,1fr)',
            margin: 16,
            padding: 16,
            gap: 12,
            border: '1px solid var(--border-color)',
            background: 'var(--background)',
            color: 'var(--color)',
          }}
        >
          <SystemDatePicker
            label="Departure"
            presentation="inline"
            value={new Date(2024, 5, 27)}
            onValueChange={() => {}}
          />
          {!large && (
            <>
              <SystemPicker
                label="Station"
                presentation="wheel"
                value="Midtown"
                options={['Village', 'Midtown', 'Harbor'].map((label) => ({
                  label,
                  value: label,
                }))}
                onValueChange={() => {}}
              />
              <PageIndicator
                count={5}
                page={2}
                accessibilityLabel="Photos"
                onPageChange={() => {}}
              />
            </>
          )}
        </main>
      </ThestralUIProvider>
    )
  )
}
