declare module 'micromatch' {
  export function contains(path: string, pattern: string | string[]): boolean
}

declare module 'marked-terminal' {
  const TerminalRenderer: new () => import('marked').Renderer
  export default TerminalRenderer
}
