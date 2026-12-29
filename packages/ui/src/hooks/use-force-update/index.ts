'use client'

import React from 'react'

const idFn = () => {}

export function useForceUpdate(isServerSide = false): () => void {
  const [, update] = React.useReducer(() => Math.random(), 0)
  return isServerSide ? idFn : update
}
