import { htmlTemplates } from '../dom/htmlHosts'
import { useDidFinishSSR } from '@thestralui/use-did-finish-ssr'
import { cloneElement, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { getThemeState } from '../hooks/useThemeState'
import type { ThemeProps, ThemeState } from '../types'

const isProd = process.env.NODE_ENV === 'production'

let debugNode: HTMLDivElement | undefined

function getDebugNode() {
  if (typeof document === 'undefined') return
  if (debugNode) return debugNode
  const node = document.createElement('div')
  node.style.height = '200px'
  node.style.overflowY = 'scroll'
  node.style.position = 'fixed'
  node.style.zIndex = '10000000'
  node.style.bottom = '30px'
  node.style.left = '30px'
  node.style.right = '30px'
  node.style.display = 'flex'
  node.style.border = '1px solid #888'
  node.style.flexDirection = 'row'
  node.style.background = 'var(--background)'
  debugNode = node
  return node
}

export function ThemeDebug({
  themeState,
  themeProps,
  children,
}: {
  themeState: ThemeState
  themeProps: ThemeProps
  children: any
}) {
  if (isProd || process.env.NODE_ENV !== 'development') return children
  return (
    <DevelopmentThemeDebug themeState={themeState} themeProps={themeProps}>
      {children}
    </DevelopmentThemeDebug>
  )
}

function DevelopmentThemeDebug({
  themeState,
  themeProps,
  children,
}: Parameters<typeof ThemeDebug>[0]) {
  const isHydrated = useDidFinishSSR()

  const [node] = useState(getDebugNode)
  useEffect(() => {
    if (node) document.body.appendChild(node)
  }, [node])

  if (
    !isHydrated ||
    !node ||
    ('disable-child-theme' in themeProps && themeProps['disable-child-theme'])
  ) {
    return children
  }

  const parentState = themeState.parentId ? getThemeState(themeState.parentId) : null

  // hsla(0, 0%, 9%, 1)

  return (
    <>
      {createPortal(
        cloneElement(
          htmlTemplates.code,
          {
            style: {
              whiteSpace: 'pre',
              maxWidth: 250,
              overflow: 'auto',
              padding: 5,
            },
          },
          `<Theme ${themeState.id} />\u00a0`,
          JSON.stringify(
            {
              name: themeState.name,
              'color-1': themeState.theme['color-1'].val,
              parentId: themeState.parentId,
              // inverses: themeState.inverses,
              isNew: themeState.isNew,
              themeProps: {
                name: themeProps.name,
              },
              parentState: {
                name: parentState?.name,
                isNew: parentState?.isNew,
              },
            },
            null,
            2
          )
        ),
        node
      )}

      {cloneElement(htmlTemplates.div, { style: { color: 'red' } }, themeState.id)}

      {children}
    </>
  )
}

ThemeDebug['displayName'] = 'ThemeDebug'
