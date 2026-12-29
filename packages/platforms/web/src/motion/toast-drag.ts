type Wrapper = NonNullable<ParentNode['parentElement']>

export function moveToast(element: Wrapper, x: number, y: number, resetOpacity = false) {
  element.style.transform = `translate3d(${x}px, ${y}px, 0)`
  if (resetOpacity) element.style.opacity = '1'
}

// simple spring animation for CSS driver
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
) {
  const {
    damping = 30,
    stiffness = 400,
    mass = 0.5,
    initialVelocityX = 0,
    initialVelocityY = 0,
    fadeOut = false,
  } = config

  const view = element.ownerDocument.defaultView!
  let x = fromX
  let y = fromY
  // use initial velocity from gesture for smooth continuation
  let velocityX = initialVelocityX
  let velocityY = initialVelocityY
  let animationId: number | null = null
  const targetX = toX
  const targetY = toY

  // for fade out, track progress based on distance traveled
  const totalDistance = Math.sqrt((toX - fromX) ** 2 + (toY - fromY) ** 2) || 1

  function step() {
    // spring physics
    const forceX = -stiffness * (x - targetX)
    const forceY = -stiffness * (y - targetY)
    const dampingForceX = -damping * velocityX
    const dampingForceY = -damping * velocityY

    const accelerationX = (forceX + dampingForceX) / mass
    const accelerationY = (forceY + dampingForceY) / mass

    velocityX += accelerationX * 0.016 // ~60fps
    velocityY += accelerationY * 0.016
    x += velocityX * 0.016
    y += velocityY * 0.016

    element.style.transform = `translate3d(${x}px, ${y}px, 0)`

    // animate opacity based on progress toward target
    if (fadeOut) {
      const distanceTraveled = Math.sqrt((x - fromX) ** 2 + (y - fromY) ** 2)
      const progress = Math.min(distanceTraveled / totalDistance, 1)
      element.style.opacity = String(1 - progress)
    }

    // check if close enough to target and velocity is low
    const distanceX = Math.abs(x - targetX)
    const distanceY = Math.abs(y - targetY)
    const speed = Math.sqrt(velocityX * velocityX + velocityY * velocityY)

    if (distanceX < 0.5 && distanceY < 0.5 && speed < 0.5) {
      element.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`
      if (fadeOut) {
        element.style.opacity = '0'
      }
      onComplete?.()
      return
    }

    animationId = view.requestAnimationFrame(step)
  }

  animationId = view.requestAnimationFrame(step)

  return () => {
    if (animationId) {
      view.cancelAnimationFrame(animationId)
    }
  }
}
