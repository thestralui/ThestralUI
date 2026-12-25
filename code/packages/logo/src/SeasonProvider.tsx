import type React from 'react'
import { useEffect } from 'react'
import { setTintFamily, type TintFamily } from './tints'

// inline script that runs before hydration to set season class on html
// auto-detects season from current date

// syncs the tint family with the value computed by the inline script
function useSeasonSync() {
  useEffect(() => {
    const computed = (window as any).__THESTRALUI_SEASON__ as TintFamily | undefined
    if (computed) {
      setTintFamily(computed)
    }
  }, [])
}

export function SeasonProvider({
  children,
}: {
  children: React.ReactNode
}): React.ReactNode {
  useSeasonSync()

  return (
    <>
      {/* disabled because were launchig v2 and its lunar new year */}
      {/* <script
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: getInlineScript(),
        }}
      /> */}
      {children}
    </>
  )
}
