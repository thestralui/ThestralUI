import type { ComponentType, ReactNode } from 'react'
import { ReaderGroupInset } from './readerGroupInset'

export interface ReaderRevealGroupProps {
  children?: ReactNode
  /** On Android, keep a fitting group visible on selection. In oversized
   * groups reveal the start with a newly focused row when they fit.
   * An oversized first action opens at its leading edge on fresh focus. */
  revealFromStart?: boolean
  /** Let an Android reader reveal end between complete rows where space permits. */
  keepRowsVisible?: boolean
}

type ReaderHost = ComponentType<
  ReaderRevealGroupProps & {
    accessible: boolean
    collapsable: boolean
  }
>

export function createReaderRevealGroup(
  ReaderGroup: ReaderHost | null,
  readInset: () => number
) {
  /** Reveal a fitting rail and caption together on fresh Android reader focus. */
  return function ReaderRevealGroup({
    children,
    revealFromStart,
    keepRowsVisible,
  }: ReaderRevealGroupProps) {
    if (!ReaderGroup) return <>{children}</>
    return (
      <ReaderGroup
        accessible={false}
        collapsable={false}
        revealFromStart={revealFromStart}
        keepRowsVisible={keepRowsVisible}
      >
        <ReaderGroupInset.Provider value={readInset()}>
          {children}
        </ReaderGroupInset.Provider>
      </ReaderGroup>
    )
  }
}
