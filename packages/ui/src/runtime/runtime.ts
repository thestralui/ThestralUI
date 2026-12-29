const key = Symbol.for('thestralui.runtime')

/** The same leaf is present in server, application and optimized dependency graphs.
 * Acquiring a runtime is lazy. Importing a component doesn't install a realm slot.
 */
export interface Runtime<Config> {
  version: 1
  config?: Config
  evaluationConfig?: Config
  warned?: boolean
  pending?: boolean
  motion?: unknown
  styling?: object
  classes?: WeakMap<object, Record<string, string>>
  originals?: WeakMap<object, Record<string, unknown>>
  tokens?: object
  input?: { release?(): void }
  media?: { unlisten(): void }
  queries?: object
  themes?: object
  profile?: ((parts: TemplateStringsArray, ...args: unknown[]) => void) & {
    print(): void
  }
  willPrint?: boolean
  avoidTracking?: boolean
  dispose: () => void
}

export function getRuntime<Config = unknown>(): Runtime<Config> {
  const runtime = ((globalThis as { [key]?: Runtime<Config> })[key] ??= {
    version: 1,
    dispose() {
      this.media?.unlisten()
      this.input?.release?.()
      this.input = this.media = this.queries = this.themes = this.styling = undefined
      this.config = this.evaluationConfig = undefined
      this.classes = this.originals = this.tokens = undefined
      this.profile = this.willPrint = this.avoidTracking = undefined
      this.warned = this.pending = undefined
    },
  } as Runtime<Config>)
  if (runtime.version !== 1) throw new Error('Incompatible ThestralUI runtime')
  return runtime
}
