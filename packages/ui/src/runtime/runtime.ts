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
  systemUi?: { menus?: object }
  overlay?: { portal?: object }
  motion?: unknown
  styling?: object
  classes?: WeakMap<object, Record<string, string>>
  originals?: WeakMap<object, Record<string, unknown>>
  tokens?: object
  input?: {
    web?: { release?(): void }
    gestures?: {
      press?: { enabled: boolean }
      sheet?: object
      ownership?: object
      freeze?: { frozen: true; enabled: boolean; warned: boolean }
    }
  }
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
      this.input?.web?.release?.()
      // Driver registration outlives a mounted app, as does the realm slot itself.
      for (const key of Object.keys(this) as (keyof Runtime<Config>)[]) {
        if (key !== 'version' && key !== 'dispose' && key !== 'motion') delete this[key]
      }
    },
  } as Runtime<Config>)
  if (runtime.version !== 1) throw new Error('Incompatible ThestralUI runtime')
  return runtime
}

// Native setup and the provider may come from separate module graphs.
export function getGestures(): NonNullable<
  NonNullable<Runtime<unknown>['input']>['gestures']
> {
  const input: NonNullable<Runtime<unknown>['input']> = (getRuntime().input ??= {})
  return (input.gestures ??= {})
}
