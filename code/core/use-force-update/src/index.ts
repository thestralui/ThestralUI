'use client'

import React from 'react'

export const isServerSide: boolean =
  process.env.THESTRALUI_TARGET === 'web' && typeof window === 'undefined'

const idFn = () => {}

export function useForceUpdate(): () => void {
  const [, update] = React.useReducer(() => Math.random(), 0)
  return isServerSide ? idFn : update
}
