'use client'

import { DocumentMarker } from '@thestralui/web/internal-runtime'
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

export const Portal = React.memo((propsIn: PortalProps): React.ReactNode => {
  const { children, passThrough, style, open, hidden } = propsIn

  const { name: themeName, layers: themeLayers } = usePortalThemeState()
  const direction = useDirection(undefined, null)
  const didHydrate = useDidFinishSSR()
  const zIndex = useStackedZIndex(getStackedZIndexProps(propsIn))

  const id = React.useId()
  const parent = React.useContext(ModalOwner)
  // Owners commonly focus a modal field from their opening effect. Mount the
  // content in that same commit so its refs are available to the effect.
  const [destination, setDestination] = React.useState<HTMLElement | null>(() =>
    propsIn.accessibilityViewIsModal && typeof document !== 'undefined'
      ? document.body
      : null
  )
  const sourceRef = React.useCallback(
    (source: HTMLTemplateElement | null) => {
      if (!source) return
      const doc = source.ownerDocument
      const resolve = () => {
        const modal = doc.defaultView?.CSS?.supports?.('selector(dialog:modal)')
          ? 'dialog:modal'
          : 'dialog[open]'
        const dialog =
          source.closest<HTMLElement>(modal) ??
          Array.from(doc.querySelectorAll<HTMLElement>(modal)).at(-1)
        // Keep external modal content inside its focus boundary. Our own
        // dialogs already share an owner across independent portal branches.
        const externalModal =
          !parent &&
          source.closest<HTMLElement>('[aria-modal="true"]:not([aria-hidden="true"])')
        const fullscreen = doc.fullscreenElement as HTMLElement | null
        setDestination(dialog ?? (externalModal || fullscreen) ?? doc.body)
      }
      resolve()
      doc.addEventListener('fullscreenchange', resolve)
      doc.addEventListener('toggle', resolve, true)
      return () => {
        doc.removeEventListener('fullscreenchange', resolve)
        doc.removeEventListener('toggle', resolve, true)
      }
    },
    [parent]
  )
  const isModal =
    !!propsIn.accessibilityViewIsModal &&
    !propsIn.accessibilityElementsHidden &&
    !hidden &&
    !passThrough &&
    didHydrate
  const owner = isModal ? id : parent
  const hostRef = React.useCallback(
    (host: HTMLSpanElement | null) => {
      if (!host) return
      if (propsIn.accessibilityElementsHidden) host.setAttribute('aria-hidden', 'true')
      else host.removeAttribute('aria-hidden')
      const releaseOwner = owner ? setModalOwner(host, owner) : undefined
      const view = host.ownerDocument.defaultView
      const viewport = view?.visualViewport
      if (!view || !viewport || style?.inset != null) return releaseOwner
      const update = () => {
        const { offsetTop, offsetLeft, width, height } = viewport
        const right = Math.max(0, view.innerWidth - width - offsetLeft)
        const bottom = Math.max(0, view.innerHeight - height - offsetTop)
        host.style.inset = [offsetTop, right, bottom, offsetLeft]
          .map((value) => value + 'px')
          .join(' ')
      }
      update()
      viewport.addEventListener('resize', update)
      viewport.addEventListener('scroll', update)
      return () => {
        viewport.removeEventListener('resize', update)
        viewport.removeEventListener('scroll', update)
        releaseOwner?.()
      }
    },
    [owner, style?.inset, propsIn.accessibilityElementsHidden]
  )
  useIsomorphicLayoutEffect(() => {
    if (isModal && destination)
      return registerModal(destination.ownerDocument, { id, parent, zIndex })
  }, [id, isModal, parent, zIndex, destination])

  if (passThrough) {
    return children
  }

  if (!didHydrate) {
    return null
  }

  // The source marker identifies the React subtree's actual document, even
  // when it was itself rendered through a portal into another window.
  return (
    <>
      <DocumentMarker ref={sourceRef} />
      {destination &&
        createPortal(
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
          destination
        )}
    </>
  )
})
