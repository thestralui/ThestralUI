# Test app visual regression

The roster in [matrix.ts](./matrix.ts) covers 44 component families on Chromium, Firefox and WebKit. Each engine captures 176 light and dark states at 390 × 844 and 1100 × 900. Accordion expands the shared Collapsible trigger and content. Avatar renders a monochrome mark with theme-aware ink. Image uses an embedded PNG with off-center color bands to expose cropping. The browser uses DPR 1, reduced motion, en-US and UTC, and the page is painted with the theme background. The spec waits for fonts and images, drives component state, then compares the entire viewport with a maximum differing pixel ratio of 0.001.

From the repository root on macOS 26 arm64, use the Playwright version in the lockfile. Build the workspace packages before starting the test app on a fresh checkout.

```sh
bun install --frozen-lockfile
bun run build
npx --no-install playwright install chromium firefox webkit
bun run gates visual-regression
```

To create the first reviewed set on the Mac or refresh it after an intentional design change, run the explicit update and compare again.

```sh
npx --no-install playwright test --config tests/visual/playwright.config.ts --update-snapshots=all
bun run gates visual-regression
```

For one case, append `--project=chromium --grep 'Button-dark-phone$'` to the update command. On a Chromium-only machine set `VISUAL_REGRESSION_CHROMIUM_ONLY=1` to select headless Chromium. A restricted run reports pending Firefox and WebKit comparisons. Review the changed PNGs under `baselines/darwin/<engine>` before accepting the update. The normal gate requires every expected filename and viewport, rejects unreferenced baselines, and disables snapshot writes. CI compares on macOS and uploads expected, actual and diff images from `apps/harness/test-results/visual-regression` on failure. On Linux, the visual-regression gate checks the Mac baseline roster. The test-integrity Playwright job compares Linux screenshots against `baselines/linux/<engine>` in its pinned browser image.

`bun test ./tests/visual/self-test.test.ts` removes a required WebKit baseline and changes the pixels in a temporary image to verify both failures and the diff artifact.

## Native phones

The [phone matrix](./native/config.ts) has four sets. Each row has a separate light and dark capture per configuration.

| Set | Source | Configurations | Images |
| --- | --- | --- | --- |
| `native` | [NativeControlsCases](../../apps/harness/visual/native/NativeControlsCases.tsx), [inputs](../../apps/harness/visual/native/InputCases.tsx) and [navigation](../../apps/harness/visual/native/NavigationCases.tsx) | `ios-glass`, `ios-compat`, `android` | 49 states × 6 = 294 |
| `components` | [NativeComponentsFit](../../apps/harness/src/usecases/NativeComponentsFit.tsx) exercises public API controls, fallbacks and narrow cards | `ios-glass`, `android` | 18 cases × 4 = 72 |
| `wiring` | [WiringCases](../../apps/harness/visual/native/WiringCases.tsx) exercises public controls, dialogs and transient messages | `ios-glass`, `android` | 10 iOS and 12 Android cases × 2 = 44 |
| `styled` | [NativeVisualCases](../../apps/harness/visual/native/VisualCases.tsx) uses the original [family fixtures](./matrix.ts) | `ios`, `android` | 44 families × 4 = 176 |

Both iOS variants run the same bundle on iPhone 17, iOS 26.2 (1206 × 2622). Each gets a disposable app copy with `UIDesignRequiresCompatibility` set to `NO` for Liquid Glass or `YES` for compatibility. The screen reports the result of Expo’s `isLiquidGlassAvailable()` before capture. Android runs on a Pixel 6, API 31 (1080 × 2400 at 420 dpi). The styled set keeps one iOS reference because the cross-platform fixtures largely draw their own controls.

### Comparing public examples with stock controls

The [public review routes](../../apps/harness/visual/native/ReviewCases.native.tsx) can also run against independent platform apps. Share only the example content. Both apps can import [BookDocument.tsx](../../apps/harness/visual/native/BookDocument.tsx) directly from React Native. Mount `LibraryDocument` as the tab page and behind the sheet, and `ReadingList` inside the sheet. This keeps the covers, row layout, typography and separators identical while each app supplies its own tabs and sheet.

Open the Android sheet at the middle of three percentage stops with `snapPoints={[100, 50, 25]}` and `defaultPosition={1}`. This selects Material’s half-expanded state, just like `BottomSheetBehavior.STATE_HALF_EXPANDED`. With only two stops, the lower stop selects a collapsed peek. Compare only the visible half-expanded state. The collapsed and expanded stops differ between the two apps.

For iOS Glass, mount [GlassArtwork](../../apps/harness/visual/native/GlassArtwork.tsx) inside the same 354 pt card in each app. Use `GlassCaption` for both labels. UIKit owns the regular and clear effects in the reference app. For AlertDialog, present the stock `UIAlertController` with `animated: true` and wait for the transition to settle before comparing frames.

### Run and review

On macOS, use existing builds matching the checkout’s React Native and Expo versions. Leave Metro port 9034 free. [The runner](./native/run.ts) uses local release and debug build paths by default. For external builds set the following paths.

| Variable | Existing build or directory |
| --- | --- |
| `NATIVE_VISUAL_IOS_APP` | Release simulator `.app` with ThestralUI native modules, Expo Glass Effect, gesture handler, safe area, screens and fonts |
| `NATIVE_VISUAL_ANDROID_APK` | Release Expo APK with the ThestralUI Material modules, Expo Blur, gesture handler, safe area, screens and loopback enabled for the test connection |
| `NATIVE_VISUAL_ANDROID_TEST_APK` | Matching instrumentation APK for the release host, defaults to `DETOX_ANDROID_TEST_PATH` if the test binary is shared |
| `NATIVE_VISUAL_PEERS` | Optional host `node_modules` directory containing matching `expo-blur`, `react-native-gesture-handler` and `react-native-screens` when those peers differ from the workspace |
| `DETOX_IOS_APP_PATH` | Debug test-app simulator `.app` for styled fixtures |
| `DETOX_ANDROID_APP_PATH`, `DETOX_ANDROID_TEST_PATH` | Debug test-app APK and its Android test APK for styled fixtures |

The release hosts supply native code. Expo embeds [this checkout’s entry](../../apps/harness/visual/native/entry.tsx) and local assets in temporary copies. Android also needs the SDK build tools, Java, `zip` and the existing `~/.android/debug.keystore` to align, sign and verify its temporary APK. The original builds stay intact. Detox drives iOS using a loopback listener for row selection. Android uses explicit activity links and ADB to check the mounted row, window and keyboard. Styled fixtures run under Detox with Metro on both platforms.

The runner creates two temporary iOS simulators and boots one read-only `Pixel_6_API_31` AVD on port 5726. Set `NATIVE_VISUAL_ANDROID_PORT` to a free even port from 5700 to 5798. Studio uses its shared device lock and honors `STUDIO_ANDROID_CONSOLE_PORT` when set. Cleanup shuts down the devices started by the runner and deletes its temporary simulators.

From the repository root, `bun run gates:native-visual` validates all four rosters and their reference samples, rejects missing, extra or incorrectly sized PNGs, and on macOS runs a fresh phone comparison. `bun test ./ci/probes/native-visual.test.ts` exercises the roster, comparator and difference calculations without phones. From `apps/harness`, run `bun run visual:native` to compare both platforms or use `bun run visual:native:ios` or `bun run visual:native:android` for one platform.

To compare the component and wiring sets together, run `bun run visual:native:components` from `apps/harness`, optionally followed by `ios` or `android`. The [Studio native visual gate](../../ci/studio.json) compares both sets as part of the full iOS and Android run. It also measures public layout props, grows rows at the largest accessibility text size and checks Android tooltip holds and taps.

For the wiring set, each baseline is a standalone Swift or Kotlin capture. Every RGBA channel must fall within the range measured at that pixel in the standalone app. Only the light iOS buttons and the two iOS spinner captures varied across the reference runs. The comparison includes every distinct frame from three button samples and 36 spinner samples per appearance. When a bare React Native host reproduced a difference, the runner also accepts an exact whole-screen match to a recorded bare frame. It never mixes bare frames or widens the standalone range with them. The [sample list](./native/config.ts) keeps the original capture numbers. The update command leaves both wiring and component references untouched.

The component set requires identical RGBA pixels over the entire screen. Seed each OS control from the first of two identical standalone Swift or Kotlin captures at the same device settings. For a declared fallback with no corresponding system widget, use the platform-style reference where available or the reviewed fallback capture. Re-run the comparison after copying a reference. A missing baseline or a single changed pixel fails the run.

The first 72 component baselines use the following sources.

| Source | Frames | Cases |
| --- | --- | --- |
| Standalone Swift | 24 | iOS controls, filled inset-grouped section and iPhone without a touch tooltip |
| Standalone Kotlin | 34 | Android controls and both Material disclosure rows |
| Bare React Native on iOS | 4 | Outlined and elevated sections. The plain view reproduced the border and shadow differences from UIKit in two captures per appearance. |
| Reviewed drawn captures | 10 | Default Progress on both platforms and the iOS checkbox, mixed checkbox and radio item |

For an intentional refresh, run these commands from `apps/harness`. The first captures and validates every selected image before writing references. The second independently recaptures the same states and compares them against the first pass. Append `ios` or `android` to the update command to limit it to that platform. To refresh individual native controls in both appearances, pass the platform or `all` followed by roster names, for example `bun run visual:native:update ios EditMenu`. The ordinary comparison runs all four sets. The update command only writes the native and styled sets.

```sh
bun run visual:native:update
bun run visual:native
bun run visual:native:review test-results/native-visual/review
```

The explicit update writes `../../tests/visual/baselines-native/<set>/<configuration>/<name>-<scheme>.png`. Inspect full-resolution captures in `test-results/native-visual/actual` and failing comparisons in `test-results/native-visual/diff`. The review command reads the baselines. Its `index.html` embeds every 420 px wide JPEG, so it can be opened alone. Use the filters for rendering issues and small iOS differences. Select a screenshot to enlarge it and use the arrow keys to compare its row.

### Public API coverage

[The roster](./native/roster.ts) names each control and state. The following inventory covers runtime exports, including wrappers and helpers without their own pixels. Each fixture exercises the public API, including any fallback it selects for that device.

| Public entry and exports | Captured state or role |
| --- | --- |
| `thestralui/glass` — `Glass`, `Glass.Group` | Regular and clear material over a gradient, plus a separate group of three adjoining surfaces. |
| `thestralui/glass/action` — `GlassButton`, `SystemFilterChip` | Regular, prominent and filled buttons, plus disclosure and symbol chips. Compatibility mode and Android can use plain or drawn buttons. |
| `/action` — `PullDownButton`, `PopUpButton`, `ContextMenu`, `EditMenu`, `SelectableText` | Open action and single-choice menus, long-pressed context and edit menus, and selection on text. Android uses drawn interaction menus. |
| `/action` — `ActionPresentationProvider`, `useActionPresentation` | `Alert`, `AlertTextField`, `ActionSheet` and `ShareSheet` shown. No sharing destination is chosen. |
| `thestralui/glass/native` — `GlassBackdrop`, `BlurTargetContext`, `SystemWindowTint` | A glass panel over the blur target on API 31. The context carries the Android target. Window tint mounts across the native screen with no visible frame of its own. |
| `/native` — `SystemToggle`, `SystemSlider`, `SystemStepper`, `SystemSegmentedControl` | Separate on and off rows, slider and stepper at 5 of 10, middle segment selected. |
| `/native` — `SystemPicker`, `SystemDatePicker`, `SystemColorWell` | Open menu, wheel, inline checkmark and radio choices, expanded date and time, combined wheels, inline date, and closed and expanded color well. Android opens a Material date dialog for inline and wheel date requests. |
| `/native` — `PageIndicator`, `Gauge`, `Chart`, `WebView`, `SystemSymbol` | Regular and compact page indicators, linear, capacity and circular gauges, bar and line charts, local HTML, and three symbols. |
| `/native` — `SwipeActionRow`, `CardInteraction`, `CommandScope`, `ReaderRevealGroup` | Swipe action on iOS and the resting Android swipe-to-dismiss row. Card and command wrappers share the row. Reader grouping wraps the gauges. |
| `/native` — `SystemServiceButton`, `Map`, `LivePhoto` | Sign in with Apple, Wallet and Apple Pay buttons, a fixed map marker, and a local paired still and movie. Android uses fallback labels, a portable map and a poster. |
| `@thestralui/private-ui/navigation-stack` — `NavigationStackProvider`, `NavigationStack`, `NavigationBar`, `NavigationToolbar`, `NavigationSearchField`, `NavigationHeaderCircle` | Expo Router stack with standard and large titles, bottom toolbar, focused search field and a separate circular header action. |
| `@thestralui/private-ui/navigation-tabs` — `NavigationTabs`, `NavigationAccessoryButton`, `NavigationScrollContent` | Tab bar with badge, separate accessory case and registered list content. The navigation package selects system bars and native tabs on iOS 26 and drawn bars and JS tabs on Android. |
| `thestralui` — `Sheet` with `native`, `Input` | Presented medium (50%), large (100%) and fit-to-content sheets. `TextFieldFocused` shows the focused editor and software keyboard. |

The glass package exposes the named input controls and menus above. Its internal `PresentationSurface` and `PresentationPortal` implement the provider’s fallback dialogs and compact sheets. Only the public `Sheet` API exposes configurable detents. The phone single-select cases are `SystemPickerMenu` and `PopUpButton`. Neither package exports a standalone phone `Select`. The [styled Select’s native option](../../packages/ui/src/components/forms/select/select.types.tsx) targets the web.

The remaining runtime exports have no independent system control to capture on these phones.

- Glass behavior, preferences and sizing helpers include `performHaptic`, `requestReaderFocus`, `useMaterialSelectionReveal`, `usePullToRefresh`, `useSystemPreferences`, `useUndoHistory`, `systemColorTokens`, `getMaterialChoiceInsets`, `getMaterialTextFocusInset`, `getMaterialTextPreview`, `minimumControlSize` and `minimumNestedControlSize`.
- The fixtures leave service operations `signInWithApple`, `addWalletPass`, `canMakeApplePayment`, `authorizeApplePayment` and `chooseLivePhoto` inactive.
- `@thestralui/private-ui/navigation-theme` supplies `createNativeNavigationTheme`, `getNativeStackScreenOptions`, `getTabScreenOptions` and `useNativeNavigationTheme`. The stack and tabs also expose `usesSystemNavigationBar`, `useNavigationScrollToTop`, `NavigationScrollBottomInset`, `useNavigationStatusBarBackground` and `useNavigationWideLayout` for configuration and state.
- `NavigationScrollGroup`, `NavigationScrollGroups`, `SectionScrollView`, `CollapsingMediaScrollView`, `MediaMosaic` and `DisclosureRows` manage scrolling or lay out caller-supplied content. `NavigationSplitView` and `NavigationSidebar` target wide layouts. The system split view requires iPad.

### Stability and sanity checks

The capture drivers set a 9:41 status bar, check reduced motion and default font scale, disable Android animation scales, use bundled Inter fonts and wait for transitions to settle. The disposable Android overlay disables Wi-Fi before entering demo mode so a late association cannot restore the status icon. On iOS the gradient is drawn before the glass is mounted. Glass and the toolbar wait three seconds for compositing and the styled Toast waits two seconds for its scroll thumb to fade. The date and time fixtures start at the same local wall time on each phone.

The [pngjs comparator](./native/compare.ts) checks full-size PNGs. For the native and styled sets, any RGBA channel difference greater than 8 counts as a changed pixel. A size mismatch or more than 0.01% changed pixels fails the comparison. For components, any channel difference in even one pixel fails. [The configuration](./native/config.ts) has no masks. The capture drivers wait for transient system UI and blinking carets to settle before saving the full frame.

The [sanity check](./native/sanity.ts) compares the original native PNGs, using the same channel tolerance. It reports glass versus compatibility and glass versus Android for each appearance and the mean of the two appearances. Android is sampled by nearest pixel center at the same relative position on the iOS grid. These are whole-screen percentages, so layout, system bars and the space around a small control all affect the result. The adjacent `sanity.json` also records exact pixel differences without channel tolerance.

Investigate every row below 1% in either iOS appearance. Check the active mode and the state on screen, then inspect which system or fallback view the public API selected. Some system controls retain the same artwork in both modes. Record the reason in [notes.ts](./native/notes.ts) and prefix wrong renders with `Issue: ` so the review flags them.
