import type { config } from '@my/config'

export type Conf = typeof config

declare module 'thestralui' {
  interface ThestralUICustomConfig extends Conf {}
}
