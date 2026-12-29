import type { Middleware } from './Floating'

export const rounded: Middleware = {
  name: 'rounded',
  fn({ x, y }) {
    return { x: Math.round(x), y: Math.round(y) }
  },
}
