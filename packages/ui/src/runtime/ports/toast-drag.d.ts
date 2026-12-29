import type { ComponentRef } from 'react'

type Wrapper = ComponentRef<'span'>
export function moveToast(
  element: Wrapper,
  x: number,
  y: number,
  resetOpacity?: boolean
): void
export function animateSpring(
  element: Wrapper,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  config: {
    damping?: number
    stiffness?: number
    mass?: number
    initialVelocityX?: number
    initialVelocityY?: number
    fadeOut?: boolean
  },
  onComplete?: () => void
): () => void
