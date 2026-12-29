import {
  ThestralUIProvider as renderer,
  setupHooks,
} from '../../../runtime/ports/component-host'
import { createContext, useContext, type Context } from 'react'
import type { AlertRequest, PresentationActions } from './presentation-types'

// Providers and hooks can enter through different module formats in the same app.
export function getPresentationContext() {
  const runtime = renderer.getOverlayRuntime()
  return (runtime.presentationContext ??= createContext<PresentationActions | null>(
    null
  )) as Context<PresentationActions | null>
}

export function checkDialog(request: AlertRequest) {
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

const missingProvider = 'Wrap your application in ActionPresentationProvider.'

export function useActionPresentation(): PresentationActions {
  const context = setupHooks()?.presentationContext
  if (!context) throw new Error(missingProvider)
  const actions = useContext(context as Context<PresentationActions | null>)
  if (!actions) throw new Error(missingProvider)
  return actions
}
