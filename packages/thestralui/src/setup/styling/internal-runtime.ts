/**
 * Private implementation boundary shared by ThestralUI workspace packages. Not public
 * API: never reexport it from `thestralui/styling`, `thestralui/styling`, `thestralui`, or
 * `@thestralui/tailwind` roots. Doing so would expose implementation details again.
 *
 * It deliberately exposes purpose-built, explicitly typed wrappers rather than raw
 * module reexports. That keeps the private declaration entry narrow and avoids
 * reconnecting the regular root barrel.
 */
import type {
  ComponentPropsWithRef,
  FunctionComponent,
  ReactElement,
  ReactNode,
} from 'react'
import { createThemeUpdateState as createThemeUpdateStateImpl } from '@thestralui/ui/styling/theme/inlineTheme'
export { getStyleNonce } from '@thestralui/web/server/node/request-store'
import { checkedRuntime, getGestures } from '@thestralui/ui/runtime/runtime'
import { plainValueToPayload as toPayload } from '@thestralui/core/style/expand/payload'
import type { TagName } from '@thestralui/core/html/index'
import { createComponent } from '@thestralui/ui/styling/createComponent'
import { createVariables as createVariablesImpl } from '@thestralui/ui/styling/createVariables'
import { html } from '@thestralui/ui/styling/html/html'
import { getBrowserWindow } from '@thestralui/web/environment/browserMedia'
import * as browserFrames from '@thestralui/web/environment/component-frames'
import { htmlTemplates as domTemplates } from '@thestralui/ui/styling/html/htmlHosts'
import {
  htmlHostConfig,
  htmlStaticConfig,
  htmlTextStaticConfig,
} from '@thestralui/ui/styling/html/htmlStaticConfig'
import { fixStyles as fixStylesImpl } from '@thestralui/ui/styling/expandStyles'
import { styleToCSS as styleToCSSImpl } from '../platform/ui/styling/styleToCSS'
import { getThemeCSSRules as getThemeCSSRulesImpl } from '../platform/ui/styling/theme/getThemeCSSRules'
import { normalizeValueWithProperty as normalizeValueWithPropertyImpl } from '@thestralui/ui/styling/normalizeValueWithProperty'
import { proxyThemeToParents as proxyThemeToParentsImpl } from '@thestralui/ui/styling/theme/proxyThemeToParents'
import type {
  FrontendComponent,
  StyleFrontend,
} from '@thestralui/ui/styling/styleFrontend'
import {
  copyAuthoredThemeScheme as copyAuthoredThemeSchemeImpl,
  ensureThemeVariable as ensureThemeVariableImpl,
} from '@thestralui/ui/styling/theme/themes'
import { transformsToString as transformsToStringImpl } from '@thestralui/ui/styling/transformsToString'
import {
  parseFont as parseFontImpl,
  registerFontVariables as registerFontVariablesImpl,
} from '@thestralui/ui/styling/insertFont'
import { createThestralUI as createThestralUIImpl } from '../createThestralUI'
import { createFrontendStyled as createFrontendStyledImpl } from '@thestralui/ui/styling/styled'
import { useThemeWithState as useThemeWithStateImpl } from '@thestralui/ui/styling/theme/useTheme'
import { ThestralUIProvider as ThestralUIProviderImpl } from '@thestralui/ui/styling/theme/ThestralUIProvider'
// Initialize the provider's platform bindings before the helpers barrel.
// Native platform detection can re-enter the web entry through the host.
import { withStaticProperties } from '@thestralui/ui/styling/withStaticProperties'
import { stylePropsUnitless } from '../properties/index'
import { textStaticConfig } from '@thestralui/ui/styling/textStaticConfig'
import { viewStaticConfig } from '@thestralui/ui/styling/viewStaticConfig'

// Generated island entries pass this opaque layer straight to Theme. Keep
// the regular provider and theme type graph out of the private declaration.
export const createCompiledThemeUpdateState: (
  values: {
    values: Record<string, string | number>
    themes?: Record<string, Record<string, string | number>>
  },
  className: string
) => unknown = createThemeUpdateStateImpl

// No root entry exports these structural elements. The DOM module owns the
// tags, and callers only add props or supply an element as a render template.
export const htmlTemplates: {
  readonly div: ReactElement<
    ComponentPropsWithRef<'div'> & { 'data-remove-scroll-container'?: boolean },
    string
  >
  readonly span: ReactElement<unknown, string>
  readonly select: ReactElement<unknown, string>
} = domTemplates
export { DocumentMarker } from '@thestralui/web/rendering/document-marker'
export {
  mergeFrontendCondition,
  regularStyleFrontend,
} from '@thestralui/ui/styling/styleFrontend'
export type * from '@thestralui/ui/styling/types/internalRuntimeTypes'

export const createVariables: (
  tokens: Record<string, any>,
  parentPath?: string,
  isFont?: boolean
) => any = createVariablesImpl as any
export const parseFont: (definition: Record<string, any>) => any = parseFontImpl as any
export const registerFontVariables: (parsedFont: any) => string[] =
  registerFontVariablesImpl
export const fixStyles: (style: Record<string, any>) => void = fixStylesImpl
export const getThemeCSSRules: (props: {
  config: any
  themeName: string
  theme: any
  names: string[]
  hasDarkLight?: boolean
  useMutatedVariables?: boolean
}) => string[] = getThemeCSSRulesImpl
export const normalizeValueWithProperty: (value: any, property?: string) => any =
  normalizeValueWithPropertyImpl
export const proxyThemeToParents: (themeName: string, theme: any) => any =
  proxyThemeToParentsImpl
export const ensureThemeVariable: (theme: any, key: string) => void =
  ensureThemeVariableImpl
export const copyAuthoredThemeScheme: <T>(target: T, source: any) => T =
  copyAuthoredThemeSchemeImpl
export const transformsToString: (transforms: object[]) => string = transformsToStringImpl
export const styleToCSS: (style: Record<string, any>) => void = styleToCSSImpl
export const useThemeWithState: (
  props: any,
  isRoot?: boolean,
  forThemeView?: boolean
) => [any, any] = useThemeWithStateImpl

export const plainValueToPayload = (value: unknown, property: string): string | null =>
  toPayload(value, property, stylePropsUnitless)

// shared-runtime pieces the platform setup module in `thestralui/styling` needs. They are
// explicitly typed here rather than reexported from their source modules, so the
// private declaration entry does not reconnect those modules' public type graph.
export const createThestralUI: (config: any) => any = createThestralUIImpl
import { setupHooks as installHooks } from './setupHooks'

// Only internal callers use the read overload before the provider mounts.
export const setupHooks = installHooks as {
  (next: Record<string, any>): void
  (): { presentationContext?: object } | undefined
}

// Frontends pass the initialized config through unchanged. Describe the provider's
// inputs here so importing the private entry doesn't load the full style graph.
type RuntimeProviderConfig = {
  parsed: boolean
  themes: Record<string, object>
  settings: { disableSSR?: boolean }
  getCSS(): string
}
type RuntimeProviderProps = {
  className?: string
  defaultTheme?: string | null
  disableInjectCSS?: boolean
  insets?: { top: number; right: number; bottom: number; left: number }
  isSubtreeRoot?: boolean
} & (
  | { config: RuntimeProviderConfig; children?: ReactNode }
  | { config?: undefined; children: ReactNode }
)
// The native scheduler is installed on the runtime itself and can change between roots.
const requestFrame: typeof browserFrames.requestFrame =
  process.env.THESTRALUI_TARGET === 'native'
    ? (run) => requestAnimationFrame(run)
    : browserFrames.requestFrame
const cancelFrame: typeof browserFrames.cancelFrame =
  process.env.THESTRALUI_TARGET === 'native'
    ? (id) => cancelAnimationFrame(id)
    : browserFrames.cancelFrame
type ViewHost = {
  view: typeof getBrowserWindow
  requestFrame: typeof requestFrame
  cancelFrame: typeof cancelFrame
  getOverlayRuntime(): Pick<
    ReturnType<typeof checkedRuntime>,
    'overlay' | 'systemUi' | 'presentationContext'
  >
}

// Both host surfaces share the same live operations. Acquiring the host
// must not touch the document, start a clock or install a runtime.
const viewHost: ViewHost = {
  view: getBrowserWindow,
  requestFrame,
  cancelFrame,
  getOverlayRuntime: checkedRuntime,
}

// The provider owns the gesture-mode freeze. Sheet reads the same selection
// on every render, including an injected scroll host on the web.
export const ThestralUIProvider: FunctionComponent<RuntimeProviderProps> &
  ViewHost & {
    getSheetGestures(): object
  } = /* @__PURE__ */ withStaticProperties(
  /* @__PURE__ */ ThestralUIProviderImpl.bind(
    null
  ) as FunctionComponent<RuntimeProviderProps>,
  {
    view: getBrowserWindow,
    requestFrame,
    cancelFrame,
    getOverlayRuntime: checkedRuntime,
    getSheetGestures() {
      const { sheet, press } = getGestures()
      return sheet ?? press
    },
  }
)

export function createFrontendStyled(
  frontend: StyleFrontend
): (
  ComponentIn: any,
  optionsOrBaseClassName?: any,
  configOrOptions?: any,
  maybeConfig?: any
) => FrontendComponent {
  return createFrontendStyledImpl(frontend)
}

// A browser select needs just these two hosts. Use the regular HTML configs
// so the option keeps its text context and both tags retain the is_DOM reset.
type SelectHosts = {
  option: FunctionComponent<{ value: string; children?: ReactNode }>
  optgroup: FunctionComponent<{ label: string; children?: ReactNode }>
}

type FrontendViews = { View: FrontendComponent; Text: FrontendComponent }

// Layout can run before a provider mounts. Return the renderer operations
// without reading a browser or capturing its scheduler during module loading.
export function createFrontendViews(frontend: 'host'): ViewHost
export function createFrontendViews(frontend: 'select'): SelectHosts
/**
 * Distinct View/Text component objects carrying `frontend`. The regular singletons
 * are untouched: only their static configuration is shared, and `createComponent`
 * does not mutate the config it receives.
 */
export function createFrontendViews(frontend: StyleFrontend): FrontendViews
export function createFrontendViews(
  frontend: StyleFrontend | 'select' | 'host'
): SelectHosts | FrontendViews | ViewHost {
  if (frontend === 'host') return viewHost
  if (frontend === 'select') {
    const option = domTemplates.option.type
    const optgroup = domTemplates.optgroup.type
    return {
      option: createComponent(htmlHostConfig(htmlTextStaticConfig, option)),
      optgroup: createComponent(htmlHostConfig(htmlStaticConfig, optgroup)),
    }
  }
  return {
    View: createComponent({
      ...viewStaticConfig,
      styleFrontend: frontend,
      displayName: 'View',
    }),
    Text: createComponent({
      ...textStaticConfig,
      styleFrontend: frontend,
      displayName: 'Text',
    }),
  }
}

/** the tags `createFrontendHTML` builds, which is every tag of the DOM contract */
export type FrontendHTMLTag = TagName

/**
 * The DOM contract's elements rebuilt on another style frontend: same tags, same
 * element defaults, same runtime, only the authoring syntax differs. Mirrors
 * `createFrontendViews`, and is safe for the same reason: the regular singletons
 * keep their own config objects and `createComponent` never mutates one.
 */
export function createFrontendHTML(
  frontend: StyleFrontend
): Record<FrontendHTMLTag, FrontendComponent> {
  const out = {} as Record<FrontendHTMLTag, FrontendComponent>
  for (const tag in html) {
    const source = html[tag as FrontendHTMLTag] as FrontendComponent & {
      rebindDOMTag?: (next: FrontendComponent) => FrontendComponent
    }
    // a tag native does not support is a thrower with nothing to rebuild
    if (!source.staticConfig) {
      out[tag as FrontendHTMLTag] = source
      continue
    }
    const rebuilt = createComponent({
      ...source.staticConfig,
      styleFrontend: frontend,
      displayName: tag,
    })
    // on native the styling component is wrapped in the dom prop mapping, which
    // the rebuild has to keep
    out[tag as FrontendHTMLTag] = source.rebindDOMTag
      ? source.rebindDOMTag(rebuilt)
      : rebuilt
  }
  return out
}

export { androidMediaSize } from '../platform/ui/styling/androidMediaSize'

export {
  registerNativeControlLabel,
  useNativeControlLabel,
} from '@thestralui/ui/behaviors/accessibility/nativeControlLabels'

export { useKeyboardTarget, type TargetKey } from '../platform/web/input/keyboardTarget'

import {
  ChoiceInput as ChoiceInputImpl,
  listenForReset as listenForResetImpl,
  type ChoiceInputProps,
} from '@thestralui/web/system-ui/choiceInput'

export const ChoiceInput: FunctionComponent<ChoiceInputProps> = ChoiceInputImpl
export const listenForReset: (
  input: HTMLInputElement | HTMLSelectElement,
  reset: (event: Event) => void
) => (() => void) | undefined = listenForResetImpl
