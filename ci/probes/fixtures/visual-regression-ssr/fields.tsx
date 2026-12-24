import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  ThestralUIProvider,
  createThestralUI,
  useTheme,
  useThemeName,
} from '@thestralui/core'
import { Field } from '@thestralui/field'
import { Input } from '@thestralui/input'
import React, { Suspense, useRef, useState } from 'react'

export const requests = [
  { locale: 'ar', label: 'الاسم', theme: 'dark', color: 'maroon' },
  { locale: 'ja', label: '名前', theme: 'light', color: 'navy' },
] as const
type Request = (typeof requests)[number]

const configs = requests.map(({ color }) => {
  const base = getDefaultThestralUIConfig()
  return createThestralUI({
    ...base,
    themes: {
      ...base.themes,
      light: { ...base.themes.light, color },
      dark: { ...base.themes.dark, color },
    },
  })
})

function Control() {
  const input = useRef<React.ComponentRef<typeof Input>>(null)
  const [saved, setSaved] = useState('')
  const { ariaProps } = Field.useFieldControl()
  return (
    <>
      <Input {...ariaProps} ref={input} />
      <button
        onClick={() =>
          setSaved(input.current instanceof HTMLInputElement ? input.current.value : '')
        }
      >
        OK
      </button>
      <output>{saved}</output>
    </>
  )
}

function Fields({ request, wait }: { request: Request; wait?: () => void }) {
  wait?.()
  const theme = useThemeName()
  const color = useTheme().color?.val
  return (
    <section lang={request.locale} data-theme={theme} data-color={color}>
      <Field>
        <Field.Label>{request.label}</Field.Label>
        <Control />
      </Field>
    </section>
  )
}

export function Page({ request, wait }: { request: Request; wait?: () => void }) {
  return (
    <ThestralUIProvider
      config={configs[requests.indexOf(request)]}
      defaultTheme={request.theme}
      disableInjectCSS
      isSubtreeRoot
    >
      <Suspense fallback={<p data-loading>{request.label}</p>}>
        <Fields request={request} wait={wait} />
      </Suspense>
    </ThestralUIProvider>
  )
}
