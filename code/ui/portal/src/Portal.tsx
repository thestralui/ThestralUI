'use client'

import { useDirection } from '@thestralui/use-direction'
import { ButtonNestingContext } from '@thestralui/stacks'
import '@thestralui/polyfill-dev'

import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import {
  ThestralUIRoot,
  Theme,
  useDidFinishSSR,
  usePortalThemeState,
} from '@thestralui/web'
import { useStackedZIndex, ZIndexHardcodedContext } from '@thestralui/z-index-stack'
import * as React from 'react'
import { createPortal } from 'react-dom'
import { getStackedZIndexProps } from './helpers'
import type { PortalProps } from './PortalProps'
import { registerModal, setModalOwner } from './modalAccessibility'

const ModalOwner = React.createContext<string | null>(null)

export const Portal = React.memo((propsIn: PortalProps) => {
  const { children, passThrough, style, open, hidden } = propsIn

  const { name: themeName, layers: themeLayers } = usePortalThemeState()
  const direction = useDirection(undefined, null)
  const didHydrate = useDidFinishSSR()
  const zIndex = useStackedZIndex(getStackedZIndexProps(propsIn))

  const id = React.useId()
  const parent = React.useContext(ModalOwner)
  const isModal =
    !!propsIn.accessibilityViewIsModal && !hidden && !passThrough && didHydrate
  const owner = isModal ? id : parent
  const hostRef = React.useCallback(
    (host: HTMLSpanElement | null) =>
      host && owner ? setModalOwner(host, owner) : undefined,
    [owner]
  )
  useIsomorphicLayoutEffect(() => {
    if (isModal) return registerModal(document, { id, parent, zIndex })
  }, [id, isModal, parent, zIndex])

  if (passThrough) {
    return children
  }

  if (!didHydrate) {
    return null
  }

  return createPortal(
    <ModalOwner.Provider value={owner}>
      <ThestralUIRoot
        ref={hostRef}
        theme={themeName}
        style={{
          zIndex,
          direction,
          position: 'fixed',
          inset: 0,
          contain: 'strict',
          pointerEvents: open ? 'auto' : 'none',
          // ios 26 safari colors the status-bar strip by hit-testing the top edge
          // of the viewport: a full-viewport fixed host whose children are all
          // invisible (opacity 0) samples as a solid white bar. visibility:hidden
          // boxes are never hit-tested, and unlike display:none they keep layout,
          // so closed-but-mounted content can still be measured. consumers pass
          // hidden while closed AND not animating out (a childless host is
          // already exempt from sampling, so default undefined is fine).
          visibility: hidden ? 'hidden' : undefined,
          // prevent mobile browser from scrolling/moving this fixed element
          touchAction: 'none',
          display: 'flex',
          ...style,
        }}
      >
        {/* the portal escapes its mount ancestry, so direct theme values have to be
          replayed here or portaled content silently falls back to the theme */}
        {themeLayers.reduceRight(
          (node, layer, index) => (
            <Theme key={index} forceClassName _themeUpdate={layer}>
              {node}
            </Theme>
          ),
          // provide computed z-index to children so nested portals can stack above
          (
            <ZIndexHardcodedContext.Provider value={zIndex}>
              <ButtonNestingContext.Provider value={false}>
                {children}
              </ButtonNestingContext.Provider>
            </ZIndexHardcodedContext.Provider>
          ) as React.ReactNode
        )}
      </ThestralUIRoot>
    </ModalOwner.Provider>,
    globalThis.document?.body
  )
})
