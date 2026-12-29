import { createContext, useState, type ReactElement } from 'react'

export const ToolbarHost = createContext<React.ComponentRef<'div'> | null>(null)
export const RegisterToolbarHost = createContext<
  ((node: React.ComponentRef<'div'> | null) => void) | undefined
>(undefined)

function ScreenLayout({ children }: { children: ReactElement }) {
  const [host, setHost] = useState<React.ComponentRef<'div'> | null>(null)
  return (
    <RegisterToolbarHost.Provider value={setHost}>
      <ToolbarHost.Provider value={host}>{children}</ToolbarHost.Provider>
    </RegisterToolbarHost.Provider>
  )
}

// Each mounted route owns its host, including retained screens in a nested stack.
function screenLayout({ children }: { children: ReactElement }) {
  return <ScreenLayout>{children}</ScreenLayout>
}

export function getScreenLayout() {
  return screenLayout
}
