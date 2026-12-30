// Historical inputs only. The target package's exports map owns the live routes.
const components = new Set(
  'accordion adapt alert-dialog avatar button card checkbox collapsible dialog field form group image input label list-item menu popover progress radio-group scroll-view select separator shapes sheet slider spacer spinner switch tabs text toast toggle-group tooltip visually-hidden'.split(
    ' '
  )
)
const privateComponents = new Set(
  'alert aspect-ratio badge breadcrumbs chip empty fast-list kbd skeleton'.split(' ')
)
const groups = new Map<string, string | null>()
for (const [target, names] of [
  [
    'thestralui/unstyled',
    'ui animate animate-presence collection dismissable focus-guard focus-scope focusable popper portal remove-scroll roving-focus z-index-stack',
  ],
  [
    'thestralui/hooks',
    'compose-refs create-context start-transition use-callback-ref use-constant use-controllable-state use-debounce use-did-finish-ssr use-direction use-element-layout use-escape-keydown use-event use-force-update use-keyboard-visible use-presence use-previous use-window-dimensions use-async',
  ],
  [
    'thestralui/styling',
    'core web helpers helpers-thestralui helpers-icon constants get-token get-font-sized font-size theme font simple-hash normalize-css-color element is-equal-shallow',
  ],
  ['thestralui/menu', 'context-menu create-menu'],
  [
    null,
    'assert calc cubic-bezier-animator config-base theme-base config-default test-design-system fake-react-native timer logo conditional-hooks code-to-html use-store thestralui-dev-config native-bundle next-plugin proxy-worm polyfill-dev codemod-flat-values',
  ],
] as const) {
  for (const name of names.split(' ')) groups.set(name, target)
}

const routes = new Map<string, string | null>([
  ['create-system-font', '@thestralui/presets/system-font/index'],
  ['animation-helpers/propertyNames', '@thestralui/core/motion/propertyNames'],
  ['animation-helpers/transitionResolver', '@thestralui/ui/runtime/transitionResolver'],
  ['helpers-thestralui/controlTextSize', 'thestralui/styling'],
  ['helpers-thestralui/labelTruncation', 'thestralui/unstyled'],
  ['helpers-thestralui/ControlSymbol', 'thestralui/unstyled'],
  ['helpers/tokenCategories', 'thestralui/styling'],
  ['core/reactNativeTypes', 'thestralui/styling'],
  ['web/keyboard-frame', 'thestralui/hooks'],
  ['text/internal-runtime', 'thestralui/unstyled'],
  ['react-native-types/legacy', '@thestralui/ui/styling/types/native/legacy'],
  ['react-native-web-lite/nativeColors', '@thestralui/web/nativeColors'],
  [
    'react-native-web-lite/dist/exports/StyleSheet/compiler/createReactDOMStyle',
    '@thestralui/web/rendering/createReactDOMStyle',
  ],
  [
    'react-native-web-lite/dist/exports/StyleSheet/preprocess',
    '@thestralui/web/rendering/preprocess',
  ],
  ['checkbox-headless', 'thestralui/checkbox'],
  ['radio-headless', 'thestralui/radio-group'],
  ['switch-headless', 'thestralui/switch'],
  ['tabs-headless', 'thestralui/tabs'],
  ['stacks', 'thestralui/stack'],
  ['linear-gradient', 'thestralui/gradient'],
  ['card/surface', 'thestralui/unstyled'],
  ['sheet/system-presentation', 'thestralui/sheet'],
  ['sheet/keyboard-avoiding-view', 'thestralui/sheet'],
  ['scroll-view/web', 'thestralui/scroll-view'],
  ['dom', '@thestralui/core/html'],
  ['create-theme', '@thestralui/core/theme/index'],
  ['animation-helpers', '@thestralui/ui/styling/motion/index'],
  ['dom/typography', '@thestralui/core/html/typography'],
  ['web/typography', 'thestralui/styling'],
  ['core/native', 'thestralui/native'],
  ['native', 'thestralui/native'],
  ['core/native-test', null],
  ['native/setup-worklets', null],
  ['native/setup-keyboard-controller', null],
  ['native/gesture-handler', 'thestralui/gesture-handler'],
  ['style-grammar/tooling', '@thestralui/tailwind/tooling'],
  ['style-grammar/tooling/candidate', '@thestralui/tailwind/classifier'],
  ['native/android-typography', '@thestralui/expo-modules/android-typography'],
  ['helpers-thestralui/performance', 'thestralui/performance'],
  ['config', 'thestralui/presets/v6'],
  ['config-v5', '@thestralui/themes/v5-builder'],
  ['config-v5/builder', '@thestralui/themes/v5-builder'],
  ['colors', '@thestralui/palettes'],
  ['shorthands', '@thestralui/presets/shorthands'],
  ['animations-css', 'thestralui/animations/css'],
  ['animations-css/animated-number', '@thestralui/web/animated-number'],
  ['animations-css/extras', 'thestralui/animations/css'],
  ['animations-react-native', 'thestralui/animations/rn'],
  ['animations-reanimated', 'thestralui/animations/reanimated'],
  ['animations-motion', 'thestralui/animations/motion'],
  ['native-registry', '@thestralui/nitro-style-engine'],
  ['floating', '@thestralui/floating-ui'],
  ['react-native-web', 'thestralui/react-native-web'],
  ['react-native-web-lite', '@thestralui/web/react-native-compat/index'],
  ['react-native-web-internals', '@thestralui/web/react-native-web-internals'],
  ['react-native-media-driver', 'thestralui/styling'],
  ['react-native-pan-responder', '@thestralui/web/input/pan/index'],
  ['react-native-use-pressable', '@thestralui/web/input/pressable-hook/index'],
  ['react-native-use-responder-events', '@thestralui/web/responder-events'],
  ['react-native-types', '@thestralui/ui/styling/types/native/index'],
  ['tailwind', 'thestralui/tailwind'],
  ['tailwind/vite', '@thestralui/vite-plugin/tailwind'],
  ['next-theme', 'thestralui/theme-persistence'],
  ['types', '@thestralui/compiler/config'],
  ['compiler-core', '@thestralui/compiler/core'],
  ['babel-plugin-fully-specified', '@thestralui/compiler/babel'],
  ['babel-plugin-fully-specified/commonjs', '@thestralui/compiler/babel/commonjs'],
  ['generate-themes', '@thestralui/compiler/generate-themes'],
  ['cli-color', '@thestralui/compiler/cli-color'],
  ['vite-plugin-cjs', '@thestralui/vite-plugin'],
  ['helpers-node', '@thestralui/cli/options'],
  ['to-tailwind', '@thestralui/cli/to-tailwind'],
])

export const registrations = new Map([
  ['@thestralui/native/setup-one-portal', 'setupOnePortal'],
  ['@thestralui/native/setup-teleport', 'setupTeleport'],
  ['@thestralui/native/setup-safe-area', 'setupSafeArea'],
  ['@thestralui/native/setup-zeego', 'setupZeego'],
  ['@thestralui/native/setup-expo-ui-menu', 'setupExpoUIMenu'],
  ['@thestralui/native/setup-burnt', 'setupBurnt'],
  ['@thestralui/native/setup-gesture-handler', 'setupGestureHandler'],
])

export function packageName(specifier: string): string {
  return specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/')
}

// null means the reference needs a human decision before it can be removed.
export function destination(specifier: string, privateUI = false): string | null {
  if (specifier === 'thestralui/native-test') return null
  if (!specifier.startsWith('@thestralui/')) return specifier
  const path = specifier.slice('@thestralui/'.length)
  const [id, ...parts] = path.split('/')
  const subpath = parts.join('/')
  if (subpath === 'package.json') {
    const moved = destination('@thestralui/' + id, privateUI)
    return moved && packageName(moved) + '/package.json'
  }
  if (path === 'badge/setup-swift-ui')
    return privateUI ? '@thestralui/expo-ui/badge' : null
  if (privateComponents.has(id) || id === 'native-nav-theme') {
    if (!privateUI) return null
    const name = id === 'native-nav-theme' ? 'navigation-' + (subpath || 'theme') : path
    return '@thestralui/private-ui/' + name
  }
  if (registrations.has(specifier)) {
    return path === 'native/setup-gesture-handler'
      ? 'thestralui/gesture-handler'
      : 'thestralui/native'
  }
  if (routes.has(path)) return routes.get(path)!
  if (/^(core|web)\/(reset\.css|dom)$/.test(path)) return 'thestralui/' + subpath
  if (/^(core|web)\/internal-runtime$/.test(path)) return 'thestralui/compiled'
  if (/^(core|web)\/(theme-update|static-resolve)$/.test(path))
    return 'thestralui/styling'
  if (/^(core|web)\/inject-styles$/.test(path))
    return '@thestralui/web/styling/inject-styles'
  if (id === 'react-native-web-lite') {
    const path = subpath.replace(/^Libraries\/Utilities\//, '')
    if (
      /^(?:without-animated|navigation|codegenNative(?:Component|Commands)|Libraries\/Pressability\/(?:Pressability|usePressability))$/.test(
        path
      )
    ) {
      return '@thestralui/web/react-native-compat/' + path
    }
    return null
  }
  if (id === 'glass' || id === 'glass-runtime') {
    return 'thestralui/glass' + (subpath ? '/' + subpath : '')
  }
  if (id === 'local-icons') return 'thestralui/icons' + (subpath ? '/' + subpath : '')
  if (id === 'static') return '@thestralui/compiler' + (subpath ? '/' + subpath : '')
  if (id === 'style-grammar') return '@thestralui/core/' + path
  if (id === 'shorthands') return '@thestralui/presets/' + path
  if (id === 'config') {
    if (/^v(5(-subtle)?|6)$/.test(subpath)) return 'thestralui/presets/' + subpath
    if (/^(animations|v5)-(css|rn|motion|reanimated)$/.test(subpath)) {
      return 'thestralui/animations/' + subpath.slice(subpath.indexOf('-') + 1)
    }
    if (/^(v6-base|v6-builder|settings)$/.test(subpath))
      return '@thestralui/presets/' + subpath
    return null
  }
  if (components.has(id)) return 'thestralui/unstyled'
  if (groups.has(id)) {
    if (!subpath) return groups.get(id)!
    if (id !== 'core' && id !== 'web' && id !== 'ui') return null
  }
  return specifier
}
