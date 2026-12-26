import type { ReactNode } from 'react'

// The analyzer resolves @fixture/ui's View to the literal host tag below.
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'fixture-view': { padding?: number; gap?: number; children?: ReactNode }
    }
  }
}
