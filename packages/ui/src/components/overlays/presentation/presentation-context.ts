import { checkedRuntime } from '../../../runtime/runtime'
import { createContext, useContext, type Context } from 'react'
import type { AlertRequest, PresentationActions } from './presentation-types'

// Providers and hooks can enter through different module formats in the same app.
function presentationContext() {
  const runtime = checkedRuntime()
  return (runtime.presentationContext ??= createContext<PresentationActions | null>(
    null
  )) as Context<PresentationActions | null>
}
export const PresentationContext = presentationContext()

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

export function useActionPresentation(): PresentationActions {
  const actions = useContext(PresentationContext)
  if (!actions) throw new Error('Wrap your application in ActionPresentationProvider.')
  return actions
}
