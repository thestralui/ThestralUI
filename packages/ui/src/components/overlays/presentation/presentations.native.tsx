'use client'

import { useLayoutEffect, useMemo, useRef, type PropsWithChildren } from 'react'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import {
  getDirectShare,
  getSystemPresentation,
  getWindowAlert,
} from './presentation-host.native'
import { checkDialog, getPresentationContext } from './presentation-context'
import type {
  AlertRequest,
  DialogResult,
  PresentationActions,
  ShareResult,
} from './presentation-types'
export { useActionPresentation } from './presentation-context'

export function ActionPresentationProvider({ children }: PropsWithChildren) {
  const dark = useThemeScheme() === 'dark'
  const messages = useMessages()
  const active = useRef(false)
  const mounted = useRef(true)
  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const actions = useMemo<PresentationActions>(() => {
    async function present<T>(run: () => Promise<T>) {
      if (active.current) throw new Error('Another presentation is active.')
      active.current = true
      try {
        return await run()
      } finally {
        active.current = false
      }
    }
    async function dialog(
      kind: 'alert' | 'actionSheet',
      request: AlertRequest
    ): Promise<DialogResult> {
      if (!mounted.current) return { action: null, values: {} }
      checkDialog(request)
      const system = getSystemPresentation(
        kind === 'actionSheet'
          ? 'ActionSheet'
          : request.fields?.length
            ? 'AlertTextField'
            : 'Alert'
      )
      if (getNativeCapabilities().platform === 'ios') {
        if (!system) return { action: null, values: {} }
        return present(() => system[kind](request))
      }
      const show = getWindowAlert(request, dark, kind)
      return show ? present(show) : { action: null, values: {} }
    }
    return {
      alert: (request) => dialog('alert', request),
      actionSheet: (request) => dialog('actionSheet', request),
      async share(request): Promise<ShareResult> {
        if (!request.items.length || request.items.some((item) => !item.value))
          throw new Error('Sharing requires a nonempty item.')
        const cancelled = { completed: false, activityType: null }
        if (!mounted.current) return cancelled
        const system = getSystemPresentation('ShareSheet')
        if (getNativeCapabilities().platform === 'ios')
          return system ? present(() => system.share(request)) : cancelled
        const share = getDirectShare(
          {
            ...request,
            shareLabel: request.shareLabel ?? messages['presentation.share'],
            cancelLabel: request.cancelLabel ?? messages['presentation.cancel'],
          },
          dark,
          () => mounted.current
        )
        return share ? present(share) : cancelled
      },
    }
  }, [dark, messages])
  const PresentationContext = getPresentationContext()
  return (
    <PresentationContext.Provider value={actions}>
      {children}
    </PresentationContext.Provider>
  )
}
