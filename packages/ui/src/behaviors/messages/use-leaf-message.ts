import { formatControlMessage } from '@thestralui/core/messages'
import { useContext } from 'react'
import { MessageContext, type Messages } from './message-context'

/** Pass localized substitutions. An explicit empty translation is intentional. */
export function useLeafMessage(
  key: keyof Messages,
  fallback: string,
  values?: Record<string, string | number>,
  override?: string
) {
  const messages = useContext(MessageContext)
  const text = override ?? messages?.[key] ?? fallback
  return values ? formatControlMessage(text, values) : text
}
