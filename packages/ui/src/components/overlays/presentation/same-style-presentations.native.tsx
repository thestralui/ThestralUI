'use client'

import { useLayoutEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react'
import { SameStyle } from '../../../behaviors/control-mode/drawnDesign'
import { PresentationSurface } from './presentation-surface'
import type {
  AlertRequest,
  DialogResult,
  Presentation,
  PresentationActions,
  ShareResult,
} from './presentation-types'

import { checkDialog, getPresentationContext } from './presentation-context'

export function ActionPresentationProvider({ children }: PropsWithChildren) {
  const [visible, setVisible] = useState<{ id: number; surface: Presentation } | null>(
    null
  )
  const mounted = useRef(true)
  const sequence = useRef(0)
  const pending = useRef<Presentation | 'system' | null>(null)
  const actions = useMemo<PresentationActions>(() => {
    function show(next: Presentation) {
      if (pending.current) throw new Error('Another presentation is active.')
      pending.current = next
      // A dismissal and its replacement can be batched into one render.
      // Each request needs its own field values, errors and chooser state.
      setVisible({ id: ++sequence.current, surface: next })
    }
    function dismiss(surface: Presentation) {
      if (pending.current !== surface) return
      pending.current = null
      setVisible(null)
    }
    const dialog = async (kind: 'alert' | 'actionSheet', request: AlertRequest) => {
      if (!mounted.current) return { action: null, values: {} }
      checkDialog(request)
      return new Promise<DialogResult>((resolve) => {
        const surface: Presentation = {
          kind,
          // An open dialog owns the choices and editor identities it displayed.
          request: {
            ...request,
            actions: request.actions.map((action) => ({ ...action })),
            fields: request.fields?.map((field) => ({ ...field })),
          },
          finish(result) {
            dismiss(surface)
            resolve(result)
          },
        }
        show(surface)
      })
    }
    return {
      alert: (request) => dialog('alert', request),
      actionSheet: (request) => dialog('actionSheet', request),
      async share(request) {
        if (!mounted.current) return { completed: false, activityType: null }
        if (!request.items.length || request.items.some((item) => !item.value))
          throw new Error('Sharing requires a nonempty item.')
        return new Promise<ShareResult>((resolve) => {
          const surface: Presentation = {
            kind: 'share',
            // Keep the preview and eventual chooser payload in sync even if
            // the caller reuses the list while the preview is open.
            request: {
              ...request,
              items: request.items.map((item) => ({ ...item })),
              excludedActivityTypes: request.excludedActivityTypes?.slice(),
            },
            isActive: () => pending.current === surface,
            finish(result) {
              dismiss(surface)
              resolve(result)
            },
          }
          show(surface)
        })
      },
    }
  }, [])
  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      const current = pending.current
      if (current === 'system') return
      if (current?.kind === 'share')
        current.finish({ completed: false, activityType: null })
      else current?.finish({ action: null, values: {} })
    }
  }, [])
  const PresentationContext = getPresentationContext()
  return (
    <PresentationContext.Provider value={actions}>
      {children}
      {visible && (
        <SameStyle>
          <PresentationSurface key={visible.id} presentation={visible.surface} />
        </SameStyle>
      )}
    </PresentationContext.Provider>
  )
}
