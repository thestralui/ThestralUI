'use client'

import { getVariableValue, useTheme, useThemeScheme } from '@thestralui/core'
import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Context,
  type PropsWithChildren,
} from 'react'
import { getDirectShare, getSystemPresentation, getWindowAlert } from './presentationHost'
import { useControlTypography } from './useControlTypography'
import { PresentationSurface } from './PresentationSurface'
import type {
  AlertRequest,
  DialogResult,
  Presentation,
  PresentationActions,
  ShareResult,
} from './presentationTypes'

// Providers and hooks can enter through different module formats in the same app.
const contextKey = Symbol.for('@thestralui/glass/presentation-context/4')
const shared = globalThis as typeof globalThis & {
  [contextKey]?: Context<PresentationActions | null>
}
const PresentationContext = (shared[contextKey] ??=
  createContext<PresentationActions | null>(null))

function checkDialog(request: AlertRequest) {
  if (!request.actions.length) throw new Error('A dialog needs at least one action.')
  if (new Set(request.actions.map((action) => action.id)).size !== request.actions.length)
    throw new Error('Dialog action IDs must be unique.')
  if (request.actions.filter((action) => action.role === 'cancel').length > 1)
    throw new Error('A dialog can have one cancel action.')
  if (
    new Set(request.fields?.map((field) => field.id)).size !==
    (request.fields?.length ?? 0)
  )
    throw new Error('Alert field IDs must be unique.')
}

export function ActionPresentationProvider({ children }: PropsWithChildren) {
  const { token: title } = useControlTypography('title')
  const { token: body } = useControlTypography('body')
  const { token: label } = useControlTypography('label')
  const scheme = useThemeScheme()
  const theme = useTheme()
  const accent = getVariableValue(
    (scheme === 'dark' ? theme.accentSoft : undefined) ?? theme.accent
  )
  const actionColor = typeof accent === 'string' ? accent : undefined
  const [visible, setVisible] = useState<{ id: number; surface: Presentation } | null>(
    null
  )
  const mounted = useRef(true)
  const sequence = useRef(0)
  const pending = useRef<Presentation | 'system' | null>(null)
  const actions = useMemo<PresentationActions>(() => {
    async function showSystem<Result>(present: () => Promise<Result>) {
      if (pending.current) throw new Error('Another presentation is active.')
      pending.current = 'system'
      try {
        return await present()
      } finally {
        pending.current = null
      }
    }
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
      const system = getSystemPresentation()
      if (system) {
        const nativeRequest = request.fields?.length
          ? { ...request, fieldTypography: body }
          : request
        return showSystem(() => system[kind](nativeRequest))
      }
      const alert =
        kind === 'alert' &&
        getWindowAlert(request, scheme === 'dark', actionColor, { title, body, label })
      if (alert) return showSystem(alert)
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
        const system = getSystemPresentation()
        if (system) return showSystem(() => system.share(request))
        const share = getDirectShare(request)
        if (share) return showSystem(share)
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
  }, [scheme, actionColor, title, body, label])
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
  return (
    <PresentationContext.Provider value={actions}>
      {children}
      {visible && <PresentationSurface key={visible.id} presentation={visible.surface} />}
    </PresentationContext.Provider>
  )
}

export function useActionPresentation(): PresentationActions {
  const actions = useContext(PresentationContext)
  if (!actions) throw new Error('Wrap your application in ActionPresentationProvider.')
  return actions
}
