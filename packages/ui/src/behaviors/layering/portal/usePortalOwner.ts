import * as React from 'react'
import type { PortalProps } from './PortalProps'
import { getCurrentDocument } from '../../../runtime/overlay/document'
import {
  initialDestination,
  registerModal,
  observeDestination,
  bindPortalHost,
} from '../../../runtime/overlay/portal'

const ModalOwner = React.createContext<string | null>(null)

export function usePortalOwner(
  propsIn: PortalProps,
  didHydrate: boolean,
  zIndex: number,
  useIsomorphicLayoutEffect: typeof React.useLayoutEffect
): {
  owner: string | null
  destination: ReturnType<typeof initialDestination>
  sourceRef: React.RefCallback<React.ComponentRef<'template'>>
  hostRef: React.RefCallback<React.ComponentRef<'span'>>
} {
  const { passThrough, hidden, style } = propsIn
  const id = React.useId()
  const parent = React.useContext(ModalOwner)
  // Owners commonly focus a modal field from their opening effect. Mount the
  // content in that same commit so its refs are available to the effect.
  const [destination, setDestination] = React.useState<
    ReturnType<typeof initialDestination>
  >(() =>
    initialDestination(
      propsIn.accessibilityViewIsModal ? getCurrentDocument() : undefined
    )
  )
  const sourceRef = React.useCallback(
    (source: React.ComponentRef<'template'> | null) => {
      if (!source) return
      return observeDestination(source, !!parent, setDestination)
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
    (host: React.ComponentRef<'span'> | null) => {
      if (!host) return
      return bindPortalHost(
        host,
        owner,
        propsIn.accessibilityElementsHidden,
        style?.inset != null
      )
    },
    [owner, style?.inset, propsIn.accessibilityElementsHidden]
  )
  useIsomorphicLayoutEffect(() => {
    if (isModal && destination) return registerModal(destination, { id, parent, zIndex })
  }, [id, isModal, parent, zIndex, destination])

  return { owner, hostRef, destination, sourceRef }
}

export { ModalOwner }
