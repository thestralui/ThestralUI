import { fireEvent } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import type { ReactNode } from 'react'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'

const config = createThestralUI(getDefaultThestralUIConfig())

export function ControlProvider({ children }: { children: ReactNode }) {
  return <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
}

export function wrap(children: ReactNode) {
  return <ControlProvider>{children}</ControlProvider>
}

export function edit(input: HTMLElement, value: string) {
  return fireEvent.change(input, { target: { value } })
}
