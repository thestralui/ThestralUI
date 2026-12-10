import { createContext, useState, type ReactElement } from 'react'

export const ToolbarHost = createContext<HTMLDivElement | null>(null)
export const RegisterToolbarHost = createContext<
  ((node: HTMLDivElement | null) => void) | undefined
>(undefined)

function ScreenLayout({ children }: { children: ReactElement }) {
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  return (
    <RegisterToolbarHost.Provider value={setHost}>
      <ToolbarHost.Provider value={host}>{children}</ToolbarHost.Provider>
    </RegisterToolbarHost.Provider>
  )
}

// Each mounted route owns its host, including retained screens in a nested stack.
export function screenLayout({ children }: { children: ReactElement }) {
  return <ScreenLayout>{children}</ScreenLayout>
}
