import { formatControlMessage } from '@thestralui/core/messages'
import { useMessages, type MessageCatalog } from './MessageProvider'

/** Pass localized substitutions. An explicit empty translation is intentional. */
export function useLeafMessage(
  key: keyof MessageCatalog,
  fallback: string,
  values?: Record<string, string | number>,
  override?: string
) {
  const messages = useMessages()
  const text = override ?? messages[key] ?? fallback
  return values ? formatControlMessage(text, values) : text
}
