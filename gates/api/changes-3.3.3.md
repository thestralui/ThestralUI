# Changes since 3.3.3

These candidate versions use the npm releases pinned in `releases.json`.
Exact entry-specific breaking changes and consumer instructions are in
[`migrations.json`](./migrations.json).

## Additions in the 3.4.0 and 4.0.0 candidates

| Package | Public change |
| --- | --- |
| `@thestralui/core` | The root, `/native`, and `/native-test` export `MessageProvider`, `useMessages`, `MessageCatalog`, and `useReducedMotion`. Pass a partial catalog to a provider. Omitted entries inherit from the parent. |
| `@thestralui/web` | The root exports `useReducedMotion()`. TypeScript also resolves the side-effect import `import '@thestralui/web/reset.css'`. |
| `@thestralui/button` | `ButtonBehaviorProps` and `useButton` explicitly accept optional `id`, `title`, `aria-label`, `aria-labelledby`, `accessibilityLabel`, and `accessibilityLabelledBy`. `ButtonFrame` accepts `variant="soft"` for a full-width frame with a hairline border. |
| `@thestralui/checkbox-headless` | `useCheckbox` returns `checkboxProps` with optional `accessible` and `aria-required`. |
| `@thestralui/radio-headless` | `useRadioGroup` can return `aria-required` on the frame. `useRadioGroupItem` accepts and forwards `aria-label`. |
| `@thestralui/switch-headless` | The native `useSwitch` props include `role` and `aria-checked`. The web props include optional `aria-required`. |
| `@thestralui/use-keyboard-visible` | `useKeyboardFrame()` returns the native keyboard's end coordinates when available. On web it returns `undefined`. |
| `@thestralui/themes` | Generated themes expose `border-color-disabled` for disabled borders and outlines. Existing authored themes can omit it. |

## Component contracts in 4.0.0

The new `KeyboardAvoidingView` and its props type are available from
`thestralui` and `@thestralui/sheet/keyboard-avoiding-view`. Place a trailing action
below a flexing scroll view to keep it reachable while typing.
[Form example](../../docs/reference/components/keyboard-avoiding-view/4.0.0.mdx)

| Package | Consumer change |
| --- | --- |
| `@thestralui/dialog`, `@thestralui/alert-dialog` and `@thestralui/popover` | Remove `branches` from Content. Popover registers its triggers internally. Set `modal` on Dialog to control trapping and outside pointer events. Alert dialogs always enforce both. Remove `modal` from AlertDialog and attach refs to its trigger or content. |
| `@thestralui/focus-scope` | Dialog, Popover and Select expose their controller props through the public package entry. Set `asChild` directly on `FocusScope`. Its controller only passes focus settings to descendants. |
| `@thestralui/radio-group` | `RadioGroup` accepts optional `dir`. Forward `'ltr'` or `'rtl'`, or omit the prop to inherit direction. Derive wrapper props from the current component. |
| `@thestralui/select` | Move `enabled`, `trapped` and the mount and unmount autofocus callbacks from Content to `Select.FocusScope`. Move `size` from Viewport to the Select root. `SelectValue` and `Select.Value` accept optional `separator`. Omit it for the catalog's multi-selection separator. Derive component statics from this release. The selection-value type still uses its single-value and multiple-value modes. `SelectContextValue` also has optional sheet viewport ID and change callback members. |
| `@thestralui/ui` | Update exact component and compound-static annotations for the radio, select, and scroll-related re-exports. |
| `thestralui` | The styled Button adds optional `title`. Its other accessible-name props retain their existing input types. It accepts `variant="soft"` for a full-width tinted bar. Derive frame props from `typeof ButtonFrame` to include the new variant. Wrappers around `facets.interactive` can read its disabled border and outline styles directly. The styled radio frame, Select parts, and scrolling components carry the new underlying contracts. Rebuild typed skins against their current exports. The root, `/web`, `/native`, and `/native-test` also export `MessageProvider` and the `MessageCatalog` type. Import `useMessages` from `@thestralui/core`. |

## Native capabilities and Tailwind

`@thestralui/constants` 3.4.0 exports native control capabilities, resolution and validation helpers. Use `getNativeCapabilities` to inspect support and `onNativeControlFailure` to receive failure notifications.

`@thestralui/tailwind` 4.0.0 adds an optional `transition` prop to View and Text. Its component types now require all three `staticConfig.styleFrontend` methods. Use a parent from `@thestralui/tailwind` for `styled()`. Preserve the original static configuration when wrapping a component so TypeScript can infer refs, non-style props and variants.

## React Native and scroll handles in 4.0.0

`@thestralui/react-native-types` now defines `InnerViewInstance` as
`ViewInstance | HTMLDivElement`. Use `React.Ref<InnerViewInstance>` when a
component can render on either platform. For a platform-specific ref, use the
corresponding member of the union. A native `getInnerViewRef()` can also return
`null`. Check the result before accessing platform-specific members.

This applies to `ScrollView` in `@thestralui/scroll-view`, `SheetScrollView` and
the `ScrollView` static on `Sheet` and `SheetControlled` in `@thestralui/sheet`,
and the scroll members of `Popover` and `Menu` in `@thestralui/popover` and
`@thestralui/menu`. Re-infer forwarded refs and compound statics when upgrading
these packages and their `@thestralui/ui` or `thestralui` re-exports.

Ordinary `ReadOnlyNode` values retain a string `textContent`.
`ReactNativeDocument` specializes the node's text type to `null`. Use
`ReadOnlyNode<string | null>` when a function handles both kinds of node.

## Native runtime defaults

| Candidate | Consumer change |
| --- | --- |
| `@thestralui/config` and `@thestralui/config-default` 4.0.0 | The v5, v5-subtle, v6, and fallback defaults use Reanimated on iOS/Android and CSS on web. Both platforms retain their shared presets. To use RN Animated without loading Reanimated, compose `@thestralui/config/v6-base` with `@thestralui/themes` and `@thestralui/config/animations-rn`. |
| `@thestralui/animations-reanimated` 4.0.0 | Install `react-native-reanimated@4.7.1` and `react-native-worklets@0.13.0` in the app. Bare React Native needs `react-native-worklets/plugin` last in Babel. Expo's Babel preset configures it automatically. Rebuild native binaries. |
| `@thestralui/native-registry` and `thestralui` 4.0.0 | The native UI entry automatically registers an available registry. Include the registry and `react-native-nitro-modules@0.37.1` in the app for autolinking, install iOS pods, and rebuild. Binaries without the module render themes through React. |
| `@thestralui/web` and `@thestralui/core` 4.0.0, `thestralui` 4.0.0 | `createThestralUI` accepts the optional boolean `settings.nativeStyleEngine`. Set it to `false` to use the React theme path on native. Compiler style-table emission still uses `experimental.nativeFastPath`. |

## Native controls and styling

The native changes affect stored component types as well as JSX call sites. Rebuild typed skins and render adapters against the same versions of the component package, core and web.

- The public role union admits `menuitemcheckbox`. Handle that role when translating ARIA roles to a native accessibility host or switching exhaustively on a role. If an adapter stores a component, resolver, driver or project configuration under its exact previous type, derive its annotation again from the installed entry.
- Button and ListItem send `fontVariationSettings` to their text. A custom skin that needs the original setting can read it from its input. Forward Button layout events using the React Native View callback signature. Use ListItem's optional `checked` input for a controlled choice row.
- The system-sheet renderer can receive Android and iOS platform names. A custom renderer can select either supported implementation and narrow the platform before calling native-only code. Popover now accepts a native mode and an external anchor identifier.
- A custom slider context provider must implement `stepThumb(index, steps)`. Apply the signed step count to the indexed thumb through the existing value-update path so bounds, disabled state and change notifications still apply.
- Public components that accept the web press props can receive `onHoverIn` and `onHoverOut`. The active browser mouse-enter and mouse-leave event types apply. Portal actions can carry an owner symbol, and native portal accessibility flags are exposed on the portal.
- Web and native SVG entries now declare the bindings each platform actually ships. Import the documented SVG component for the target. The native platform resolves the types of the pinned native SVG package.

The browser navigation adapter imports the named `navigation` export from `@thestralui/react-native-web-lite/navigation`. It exposes the browser controls, their element and scroll refs, the direction flag, and the supported press callbacks.

## Native candidate versions

The 65 candidates below use the 3.3.3 reference. The 495 newly versioned additions are listed by package, entry and binding. [Public additions](./additions-3.3.3.json)

| Candidate | Packages |
| --- | --- |
| 4.0.0 | `@thestralui/accordion`, `@thestralui/alert-dialog`, `@thestralui/avatar`, `@thestralui/button`, `@thestralui/card`, `@thestralui/checkbox`, `@thestralui/cli`, `@thestralui/collapsible`, `@thestralui/config`, `@thestralui/core`, `@thestralui/create-menu`, `@thestralui/dialog`, `@thestralui/field`, `@thestralui/focus-scope`, `@thestralui/form`, `@thestralui/group`, `@thestralui/image`, `@thestralui/label`, `@thestralui/linear-gradient`, `@thestralui/list-item`, `@thestralui/menu`, `@thestralui/metro-plugin`, `@thestralui/popover`, `@thestralui/popper`, `@thestralui/progress`, `@thestralui/radio-group`, `@thestralui/react-native-web`, `@thestralui/react-native-web-internals`, `@thestralui/select`, `@thestralui/separator`, `@thestralui/shapes`, `@thestralui/sheet`, `@thestralui/slider`, `@thestralui/spacer`, `@thestralui/spinner`, `@thestralui/stacks`, `@thestralui/static`, `@thestralui/switch`, `@thestralui/tabs`, `@thestralui/tailwind`, `@thestralui/test-design-system`, `@thestralui/text`, `@thestralui/toast`, `@thestralui/toggle-group`, `@thestralui/tooltip`, `@thestralui/ui`, `@thestralui/visually-hidden`, `@thestralui/vite-plugin`, `@thestralui/web`, `thestralui` |
| 3.5.0 | `@thestralui/eslint-plugin` |
| 3.4.0 | `@thestralui/compiler-core`, `@thestralui/constants`, `@thestralui/context-menu`, `@thestralui/dom`, `@thestralui/helpers`, `@thestralui/helpers-thestralui`, `@thestralui/input`, `@thestralui/logo`, `@thestralui/native`, `@thestralui/portal`, `@thestralui/react-native-svg`, `@thestralui/react-native-use-responder-events`, `@thestralui/react-native-web-lite`, `@thestralui/roving-focus` |

| Package | Additional public change |
| --- | --- |
| `@thestralui/config` | The v6 default config publishes its highContrastThemes overrides. |
| `@thestralui/context-menu` | ContextMenu.Arrow now accepts the optional onHoverIn and onHoverOut callbacks through its inherited stack props. |
| `@thestralui/eslint-plugin` | Registers the no-layered-glass rule. |
| `@thestralui/helpers` | Font packages can import the server-safe `createFont` constructor without initializing a renderer. |
| `@thestralui/helpers-thestralui` | Publishes the ControlSymbol and SystemSymbol subpath. |
| `@thestralui/menu` | The compound menu uses the shared optional hover callback props. |
| `@thestralui/native` | Load the Android typography XML plugin from the Node-based Expo prebuild configuration. |
| `@thestralui/react-native-svg` | The native SVG renderer uses the application-installed react-native-svg peer ^15.16.0. The web entry renders browser SVG components. |
| `@thestralui/react-native-use-responder-events` | setResponderId accepts the optional previous responder ID during replacement. |
| `@thestralui/react-native-web-internals` | Re-exports the new optional previous responder ID argument. Check `processColor` results for both `null` and `undefined` before using them as numbers. Read the optional CSS strings `boxShadow` and `textShadow` from `preprocess` and `processStyle` results. |

## Standalone Glass imports in 4.0.0

The standalone root exports `Glass`, including its `Group` static, and the surface and group prop types. Apps using the native controls from a 4.0.0 preview should update their import paths. The `thestralui` exports for `Glass` and `GlassButton` keep their names.

Import the actions and their types from `@thestralui/glass/action`. The remaining controls and their types use `@thestralui/glass/native`. The packed action entry declares 9 values and 15 types. The native entry declares 30 values and 28 types. ESM and CommonJS consumers see identical names and signatures through the declarations next to each JavaScript entry.

| Control family | Bindings and associated types |
| --- | --- |
| Actions | GlassButton, SystemFilterChip, PopUpButton, PullDownButton, ContextMenu, EditMenu, SelectableText, ActionPresentationProvider, and useActionPresentation |
| Inputs | SystemPicker, SystemSegmentedControl, SystemDatePicker, SystemSlider, SystemStepper, SystemToggle, and SystemColorWell |
| Content | Chart, Gauge, WebView, and PageIndicator |
| Services | Map, LivePhoto, SystemServiceButton, Apple payment and sign-in functions, Wallet passes, and photo selection |
| Interactions and appearance | CardInteraction, SwipeActionRow, CommandScope, undo and refresh hooks, SystemSymbol, SystemWindowTint, preferences, and haptics |
| Backdrop | GlassBackdrop and GlassBackdropProps |
| System colors | System color tokens |

The public package installs its platform implementation in `@thestralui/glass-runtime`. Neither Glass package has a pinned stable npm release. The packed API reports list each declaration and export condition for this first release. [Glass API](reports/thestralui--glass.api) · [Platform implementation API](reports/thestralui--glass-runtime.api)

## Rendering, focus and component lifetimes

- Wrap a server render and its CSS extractions in `withCSSRequest` from `@thestralui/core` or `@thestralui/web`. For streaming renders, start the request before calling the renderer. Custom overlay hosts can use `StackZIndexRoot` from `@thestralui/z-index-stack` to isolate layer order.
- `Collection.Slot` forwards host attributes, styles and handlers. Headless tabs accept `dir` and `keyboardNavigation`. Set `keyboardNavigation={false}` when an enclosing focus group already handles arrow keys. Tab press details can include `nativeEvent`.
- `ResetPresence` accepts `disabled`, and `PresenceChild` accepts `passThrough`. The new `AnimatePresence.present` flag is reserved for internal exit handling.
- Use the `react-native` condition for native Input, TextArea and ScrollView types. Native field callbacks expose `type` and `target.value`. DOM clipboard handlers are web-only. Pass `useSwitch` a ref to its actual button or native view.

### Updating wrappers and renderers

- For a custom `createImage` adapter, infer the wrapper props with `React.ComponentProps<typeof AdaptedImage>` and pass the adapter's required props. The returned component exposes only the loading methods its underlying component provides. For example, call `Image.prefetch(url)` when your adapter has no `prefetch` method.
- Remove `freezeContentsWhenHidden` from Popover and Tooltip content. Use the root mount policy or conditionally mount the content. Remove `handleDisableScroll` from Sheet and native sheet renderers. Configure the scrolling child directly and use `disableDrag` for sheet gestures.
- In `NativeMenuComponents`, supply a source to the image slot. Its optional iOS settings are `style` and `lazy`. Supply SF Symbol names to the icon slot.
- `createTokens` preserves individual scale values. Narrow relative lengths before arithmetic and check that an optional category exists before indexing it.
