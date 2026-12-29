'use client'

import React from 'react'
import { isWeb } from '../../runtime/environment'

import { getWindowSize, subscribe } from '../../runtime/hook-ports'
import type { WindowSize } from './types'
import { initialValue } from './initialValue'

export function useWindowDimensions({
  serverValue = initialValue,
}: { serverValue?: WindowSize } = {}): WindowSize {
  return React.useSyncExternalStore(subscribe, getWindowSize, () =>
    isWeb ? serverValue : getWindowSize()
  )
}
