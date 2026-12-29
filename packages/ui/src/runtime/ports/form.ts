import type { ComponentRef } from 'react'

export let activateSubmitter: (node: unknown) => void

export let formHost: (node: unknown) => ComponentRef<'form'> | null

export let requestFormSubmission: (
  form: ComponentRef<'form'>
) => (submitter?: ComponentRef<'span'> | null) => void

export let focusInvalid: (
  control: {
    focus?: () => void
    select?: () => void
    tagName?: string
    closest?: (
      selector: string
    ) => NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>> | null
    matches?: (selector: string) => boolean
  } | null
) => boolean

export let retainsSubmitFocus: (
  trigger: unknown,
  requireConnected?: boolean
) => trigger is ComponentRef<'span'>

export function bindForm(host: {
  activateSubmitter: typeof activateSubmitter
  formHost: typeof formHost
  requestFormSubmission: typeof requestFormSubmission
  focusInvalid: typeof focusInvalid
  retainsSubmitFocus: typeof retainsSubmitFocus
}) {
  ;({
    activateSubmitter,
    formHost,
    requestFormSubmission,
    focusInvalid,
    retainsSubmitFocus,
  } = host)
}
