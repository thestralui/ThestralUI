import type { CreateShorthands } from '../config/schema'

export function createShorthands<A extends CreateShorthands>(shorthands: A): A {
  return Object.freeze(shorthands)
}
