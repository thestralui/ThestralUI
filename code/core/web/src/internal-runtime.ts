/**
 * Private implementation boundary shared by ThestralUI workspace packages. Not public
 * API: never reexport it from `@thestralui/web`, `@thestralui/core`, `thestralui`, or
 * `@thestralui/tailwind` roots. Doing so would expose implementation details again.
 *
 * It deliberately exposes purpose-built, explicitly typed wrappers rather than raw
 * module reexports. That keeps the private declaration entry narrow and avoids
 * reconnecting the regular root barrel.
 */
import type {
  ComponentPropsWithRef,
  ComponentRef,
  FunctionComponent,
  ReactElement,
  ReactNode,
} from 'react'
import { getCurrentDocument as getCurrentDocumentImpl } from './helpers/browserStyles'
import { createThemeUpdateState as createThemeUpdateStateImpl } from './helpers/inlineTheme'
export { getStyleNonce } from './helpers/requestStore'
import { stylePropsUnitless } from '@thestralui/helpers'
import type { TagName } from '@thestralui/dom'
import { createComponent } from './createComponent'
import { createVariables as createVariablesImpl } from './createVariables'
import { html } from './dom/html'
import { htmlTemplates as domTemplates } from './dom/htmlHosts'
import { fixStyles as fixStylesImpl } from './helpers/expandStyles'
import { styleToCSS as styleToCSSImpl } from './helpers/styleToCSS'
import { getThemeCSSRules as getThemeCSSRulesImpl } from './helpers/getThemeCSSRules'
import { normalizeValueWithProperty as normalizeValueWithPropertyImpl } from './helpers/normalizeValueWithProperty'
import { proxyThemeToParents as proxyThemeToParentsImpl } from './helpers/proxyThemeToParents'
import type { FrontendComponent, StyleFrontend } from './helpers/styleFrontend'
import {
  copyAuthoredThemeScheme as copyAuthoredThemeSchemeImpl,
  ensureThemeVariable as ensureThemeVariableImpl,
} from './helpers/themes'
import { transformsToString as transformsToStringImpl } from './helpers/transformsToString'
import {
  parseFont as parseFontImpl,
  registerFontVariables as registerFontVariablesImpl,
} from './insertFont'
import { createThestralUI as createThestralUIImpl } from './createThestralUI'
import { setupHooks as setupHooksImpl } from './setupHooks'
import { createFrontendStyled as createFrontendStyledImpl } from './styled'
import { useThemeWithState as useThemeWithStateImpl } from './hooks/useTheme'
import { ThestralUIProvider as ThestralUIProviderImpl } from './views/ThestralUIProvider'
import { textStaticConfig } from './views/textStaticConfig'
import { viewStaticConfig } from './views/viewStaticConfig'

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
export { DocumentMarker } from './dom/DocumentMarker'
// A non-browser consumer can load this entry without any stylesheet types.
type OwnerDocument =
  ComponentRef<'template'> extends { ownerDocument: infer Owner } ? Owner : never
export const getCurrentDocument: (
  node?: { ownerDocument: OwnerDocument } | null
) => OwnerDocument | undefined = getCurrentDocumentImpl
export { mergeFrontendCondition, regularStyleFrontend } from './helpers/styleFrontend'
export type * from './internalRuntimeTypes'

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

// the one scalar-to-css boundary used by frontends before they mint a conditional
// value. strings already carry their authored units; finite numbers use the same
// property table as direct atomic styles on both web and native.
export const plainValueToPayload = (value: unknown, property: string): string | null => {
  if (typeof value === 'string') return value
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  if (
    property === 'rotate' ||
    property === 'rotateX' ||
    property === 'rotateY' ||
    property === 'rotateZ'
  ) {
    return value === 0 ? '0' : `${value}deg`
  }
  if (
    property === 'x' ||
    property === 'y' ||
    property === 'perspective' ||
    property === 'translateX' ||
    property === 'translateY'
  ) {
    return value === 0 ? '0' : `${value}px`
  }
  return stylePropsUnitless[property as keyof typeof stylePropsUnitless]
    ? String(value)
    : `${value}px`
}

// shared-runtime pieces the platform setup module in `@thestralui/core` needs. They are
// explicitly typed here rather than reexported from their source modules, so the
// private declaration entry does not reconnect those modules' public type graph.
export const createThestralUI: (config: any) => any = createThestralUIImpl
export const setupHooks: (hooks: Record<string, any>) => void = setupHooksImpl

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
export const ThestralUIProvider =
  ThestralUIProviderImpl as FunctionComponent<RuntimeProviderProps>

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

/**
 * Distinct View/Text component objects carrying `frontend`. The regular singletons
 * are untouched: only their static configuration is shared, and `createComponent`
 * does not mutate the config it receives.
 */
export function createFrontendViews(frontend: StyleFrontend): {
  View: FrontendComponent
  Text: FrontendComponent
} {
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

export { androidMediaSize } from './helpers/androidMediaSize'

export {
  registerNativeControlLabel,
  useNativeControlLabel,
} from './helpers/nativeControlLabels'

export { useKeyboardTarget, type TargetKey } from './helpers/keyboardTarget'

import {
  ChoiceInput as ChoiceInputImpl,
  listenForReset as listenForResetImpl,
  type ChoiceInputProps,
} from './helpers/choiceInput'

export const ChoiceInput: FunctionComponent<ChoiceInputProps> = ChoiceInputImpl
export const listenForReset: (
  input: HTMLInputElement | HTMLSelectElement,
  reset: (event: Event) => void
) => (() => void) | undefined = listenForResetImpl
