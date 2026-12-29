// Media, window dimensions and component hooks subscribe to the browser or native viewport.
export type Size = { width: number; height: number }
export type WindowSize = Size & { scale: number; fontScale: number }
export type WindowSizeListener = (size: WindowSize) => void

export interface MediaQueryList {
  addListener(listener: () => void): void
  removeListener(listener: () => void): void
  match?: (query: string, dimensions: Size) => boolean
  readonly matches: boolean
}

export type MatchMedia = (query: string) => MediaQueryList

export interface Viewport {
  getWindowSize(): WindowSize
  subscribe(listener: WindowSizeListener): () => void
  matchMedia: MatchMedia
}
