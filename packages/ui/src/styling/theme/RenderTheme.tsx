import type { ReactNode } from 'react'
import type { ThemeState } from '../types/types'

export const RenderTheme = ({ children }: { state: ThemeState; children: ReactNode }) =>
  children
