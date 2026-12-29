'use client'

import { createContext } from 'react'
import type { AllGroupContexts } from './types/types'

export const GroupContext = createContext<AllGroupContexts | null>(null)
