const key = Symbol.for('thestralui.runtime')

/** The same leaf is present in server, application and optimized dependency graphs.
 * Acquiring a runtime is lazy. Importing a component doesn't install a realm slot.
 */
export interface Runtime<Config> {
  version: 1
  requestFrame?: (run: () => void) => number
  config?: Config
  evaluationConfig?: Config
  warned?: boolean
  pending?: ReturnType<typeof setTimeout>
  configuredBy?: WeakSet<object>
  dev?: { visualizer?: boolean | { key?: string; delay?: number } }
  nativeStyleSetup?: object
  nativeStyles?: { dispose(): void }
  nativeHosts?: { dispose(): void }
  nativeBridgeIds?: WeakMap<object, number>
  themeContext?: object
  configContext?: object
  menuContext?: object
  presentationContext?: object
  systemUi?: {
    nativeDesign?: boolean
    sameStyleGlass?: object
    menus?: object
    burnt?: object
    toasts?: { dispose(): void }
    toastNative?: { next: number; indicator?: object }
  }
  overlay?: {
    portal?: object
    popovers?: Set<(open: boolean) => void>
    tooltips?: Set<(open: boolean) => void>
  }
  motion?: unknown
  styling?: object
  classes?: WeakMap<object, Record<string, string>>
  originals?: WeakMap<object, Record<string, unknown>>
  tokens?: object
  controls?: object
  input?: {
    pointer?: object
    web?: { release?(): void }
    gestures?: {
      config?: object
      press: {
        enabled: boolean
        Gesture: unknown
        GestureDetector: unknown
        ScrollView: unknown
        RootView: unknown
      }
      sheet?: object
      ownership?: object
      freeze?: { frozen: true; enabled: boolean; warned: boolean }
    }
  }
  media?: { unlisten(): void }
  queries?: object
  matches?: object
  safeArea?: object
  matchMedia?: (query: string) => unknown
  disableMediaTouch?: boolean
  themes?: object
  profile?: ((parts: TemplateStringsArray, ...args: unknown[]) => void) & {
    print(): void
  }
  willPrint?: boolean
  dispose?: () => void
}

// Querying the active config must not install a runtime during import.
export const currentRuntime = <Config = unknown>(): Runtime<Config> | undefined =>
  (globalThis as { [key]?: Runtime<Config> })[key]

// Small readers and driver registrations can run before application setup.
// Keep the teardown implementation with the owner that acquires the runtime.
export const runtimeState = <Config = unknown>(): Runtime<Config> =>
  ((globalThis as { [key]?: Runtime<Config> })[key] ??= { version: 1 })

// Integrations can register before the first config. They must validate the
// existing owner too, without installing the application's teardown callback.
export function checkedRuntime<Config = unknown>(): Runtime<Config> {
  const runtime = runtimeState<Config>()
  if (runtime.version !== 1) throw new Error('Incompatible ThestralUI runtime')
  return runtime
}

export function getRuntime<Config = unknown>() {
  const runtime = checkedRuntime<Config>()
  runtime.dispose ??= dispose
  return runtime as Runtime<Config> & { dispose(): void }
}

function dispose(this: Runtime<unknown>) {
  if (process.env.THESTRALUI_TARGET === 'native') {
    this.nativeStyles?.dispose()
    this.nativeHosts?.dispose()
  }
  this.systemUi?.toasts?.dispose()
  if (this.systemUi?.toastNative) this.systemUi.toastNative.indicator = undefined
  if (process.env.NODE_ENV === 'development' && this.pending) clearTimeout(this.pending)
  this.media?.unlisten()
  this.input?.web?.release?.()
  // Driver registration outlives a mounted app, as does the realm slot itself.
  for (const key of Object.keys(this) as (keyof Runtime<unknown>)[]) {
    if (
      key !== 'version' &&
      key !== 'dispose' &&
      key !== 'motion' &&
      (process.env.THESTRALUI_TARGET !== 'native' || key !== 'nativeBridgeIds') &&
      key !== 'menuContext' &&
      key !== 'presentationContext'
    )
      delete this[key]
  }
}

// Native setup and the provider may come from separate module graphs.
export function getGestures(): NonNullable<
  NonNullable<Runtime<unknown>['input']>['gestures']
> {
  const input: NonNullable<Runtime<unknown>['input']> = (checkedRuntime().input ??= {})
  return (input.gestures ??= {
    press: {
      enabled: false,
      Gesture: null,
      GestureDetector: null,
      ScrollView: null,
      RootView: null,
    },
  })
}
