'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'
import english from './en'
import type { AdditionMessages } from './addition-keys'

type CoreMessageKey =
  | 'dialog.close'
  | 'select.valueSeparator'
  | 'sheet.handle'
  | 'slider.minimum'
  | 'slider.maximum'
  | 'slider.value'
  | 'toast.region'
  | 'toast.close'

export type MessageCatalog = Pick<typeof english, CoreMessageKey> &
  Partial<typeof english> &
  AdditionMessages
type Messages = typeof english & AdditionMessages
const MessageContext = createContext<Messages | null>(null)

// A provider always supplies a complete catalog. Without one a component
// can ship just its own English labels.
export function useComponentMessages<K extends keyof typeof english>(
  defaults: Pick<typeof english, K>
): Readonly<Pick<typeof english, K>> {
  return useContext(MessageContext) ?? defaults
}

export function useMessages(): Readonly<Messages> {
  return useComponentMessages(english)
}

/** Component props override these messages. Omitted entries inherit the enclosing catalog. */
export function MessageProvider({
  messages,
  children,
}: {
  messages: Partial<MessageCatalog>
  children?: ReactNode
}) {
  const parent = useMessages()
  const value = useMemo(() => {
    const merged = { ...parent }
    for (const [key, message] of Object.entries(messages)) {
      if (message !== undefined) merged[key as keyof MessageCatalog] = message
    }
    return merged
  }, [messages, parent])
  return <MessageContext.Provider value={value}>{children}</MessageContext.Provider>
}
