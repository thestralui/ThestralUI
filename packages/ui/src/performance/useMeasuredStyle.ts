'use client'

import { useStyle } from '../styling/useStyle'
import { type StylePiece, type TextStyle } from '../styling/types/types'
import { useEffect, useRef } from 'react'
import { readClock } from '../runtime/hook-ports'
import { deliver, startStyleTiming, type StyleTiming } from './timings'

/** Times useStyle and delivers its sample after the React render commits. */
export function useMeasuredStyle(
  piece: StylePiece | null | undefined,
  label: string,
  onMeasure?: (event: StyleTiming) => void
): TextStyle | undefined {
  'use no memo'

  const finish = piece && onMeasure ? startStyleTiming(readClock(), label) : undefined
  const result = useStyle(piece)
  const timing = finish?.()
  const delivered = useRef<StyleTiming>(undefined)
  useEffect(() => {
    if (timing && onMeasure && delivered.current !== timing) {
      delivered.current = timing
      deliver(onMeasure, timing)
    }
  }, [timing, onMeasure])
  return result
}
