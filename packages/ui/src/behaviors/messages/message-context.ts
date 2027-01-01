'use client'

import { createContext } from 'react'
import type { AdditionMessages } from './addition-keys'
import type english from './en'

export type Messages = typeof english & AdditionMessages
export const MessageContext = createContext<Messages | null>(null)
