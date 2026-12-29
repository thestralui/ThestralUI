import type { ComponentRef } from 'react'

export function activateSubmitter(node: unknown): void
export function formHost(node: unknown): ComponentRef<'form'> | null
export function requestFormSubmission(
  form: ComponentRef<'form'>
): (submitter?: ComponentRef<'span'> | null) => void
export function focusInvalid(
  control: {
    focus?: () => void
    select?: () => void
    tagName?: string
    closest?: (
      selector: string
    ) => NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>> | null
    matches?: (selector: string) => boolean
  } | null
): boolean
export function retainsSubmitFocus(
  trigger: unknown,
  requireConnected?: boolean
): trigger is ComponentRef<'span'>
