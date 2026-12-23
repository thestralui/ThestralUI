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
npx --no-install playwright test --config code/test-app/visual/playwright.config.ts --update-snapshots=all
bun run gates visual-regression
```

For one case, append `--project=chromium --grep 'Button-dark-phone$'` to the update command. On a Chromium-only machine set `VISUAL_REGRESSION_CHROMIUM_ONLY=1` to select headless Chromium. A restricted run reports pending Firefox and WebKit comparisons. Review the changed PNGs under `baselines/darwin/<engine>` before accepting the update. The normal gate requires every expected filename and viewport, rejects unreferenced baselines, and disables snapshot writes. CI compares on macOS and uploads expected, actual and diff images from `code/test-app/test-results/visual-regression` on failure. On Linux, the visual-regression gate checks the Mac baseline roster. The test-integrity Playwright job compares Linux screenshots against `baselines/linux/<engine>` in its pinned browser image.

`bun test ./code/test-app/visual/self-test.test.ts` removes a required WebKit baseline and changes the pixels in a temporary image to verify both failures and the diff artifact.

## Native phones

The [phone matrix](./native/config.ts) has two sets. Each row has a separate light and dark capture per configuration.

| Set | Source | Configurations | Images |
| --- | --- | --- | --- |
| `native` | [NativeControlsCases](./native/NativeControlsCases.tsx), [inputs](./native/InputCases.tsx) and [navigation](./native/NavigationCases.tsx) | `ios-glass`, `ios-compat`, `android` | 49 states × 6 = 294 |
| `styled` | [NativeVisualCases](./native/VisualCases.tsx) uses the original [family fixtures](./matrix.ts) | `ios`, `android` | 44 families × 4 = 176 |

Both iOS variants run the same bundle on iPhone 17, iOS 26.2 (1206 × 2622). Each gets a disposable app copy with `UIDesignRequiresCompatibility` set to `NO` for Liquid Glass or `YES` for compatibility. The screen reports the result of Expo’s `isLiquidGlassAvailable()` before capture. Android runs on a Pixel 6, API 31 (1080 × 2400 at 420 dpi). The styled set keeps one iOS reference because the cross-platform fixtures largely draw their own controls.

### Run and review

On macOS, use existing builds matching the checkout’s React Native and Expo versions. Leave Metro port 9034 free. [The runner](./native/run.ts) uses local release and debug build paths by default. For external builds set the following paths.

| Variable | Existing build or directory |
| --- | --- |
| `NATIVE_VISUAL_IOS_APP` | Release simulator `.app` with ThestralUI native modules, Expo Glass Effect, gesture handler, safe area, screens and fonts |
| `NATIVE_VISUAL_ANDROID_APK` | Release Expo APK with the ThestralUI Material modules, Expo Blur, gesture handler, safe area and screens |
| `NATIVE_VISUAL_PEERS` | Optional host `node_modules` directory containing matching `expo-blur`, `react-native-gesture-handler` and `react-native-screens` when those peers differ from the workspace |
| `DETOX_IOS_APP_PATH` | Debug test-app simulator `.app` for styled fixtures |
| `DETOX_ANDROID_APP_PATH`, `DETOX_ANDROID_TEST_PATH` | Debug test-app APK and its Android test APK for styled fixtures |

The release hosts supply native code. Expo embeds [this checkout’s entry](./native/entry.tsx) and local assets in temporary copies. Android also needs the SDK build tools, Java, `zip` and the existing `~/.android/debug.keystore` to align, sign and verify its temporary APK. The original builds stay intact. Detox drives iOS using a loopback listener for row selection. Android uses explicit activity links and ADB to check the mounted row, window and keyboard. Styled fixtures run under Detox with Metro on both platforms.

The runner creates two temporary iOS simulators and boots one read-only `Pixel_6_API_31` AVD on port 5584. Set `NATIVE_VISUAL_ANDROID_PORT` to change the port. Ports 5560 and 5566 are reserved. Cleanup shuts down the devices started by the runner and deletes its temporary simulators.

From the repository root, `bun run gates:native-visual` validates both rosters, rejects missing, extra or incorrectly sized PNGs, and on macOS runs a fresh phone comparison. `bun test ./scripts/gates/native-visual.test.ts` exercises the roster, comparator and difference calculations without phones. From `code/test-app`, run `bun run visual:native` to compare both platforms or use `bun run visual:native:ios` or `bun run visual:native:android` for one platform.

For an intentional refresh, run these commands from `code/test-app`. The first captures and validates every selected image before writing references. The second independently recaptures the same states and compares them against the first pass. Append `ios` or `android` to the update command to limit it to that platform. To refresh individual native controls in both appearances, pass the platform or `all` followed by roster names, for example `bun run visual:native:update ios EditMenu`. Comparison commands always run both sets.

```sh
bun run visual:native:update
bun run visual:native
bun run visual:native:review test-results/native-visual/review
```

Only the explicit update writes `visual/baselines-native/<set>/<configuration>/<name>-<scheme>.png`. Inspect full-resolution captures in `test-results/native-visual/actual` and failing comparisons in `test-results/native-visual/diff`. The review command reads the baselines. Its `index.html` embeds every 420 px wide JPEG, so it can be opened alone. Use the filters for rendering issues and small iOS differences. Select a screenshot to enlarge it and use the arrow keys to compare its row.

### Public API coverage

[The roster](./native/roster.ts) names each control and state. The following inventory covers runtime exports, including wrappers and helpers without their own pixels. Each fixture exercises the public API, including any fallback it selects for that device.

| Public entry and exports | Captured state or role |
| --- | --- |
| `@thestralui/glass` — `Glass`, `Glass.Group` | Regular and clear material over a gradient, plus a separate group of three adjoining surfaces. |
| `@thestralui/glass/action` — `GlassButton`, `SystemFilterChip` | Regular, prominent and filled buttons, plus disclosure and symbol chips. Compatibility mode and Android can use plain or drawn buttons. |
| `/action` — `PullDownButton`, `PopUpButton`, `ContextMenu`, `EditMenu`, `SelectableText` | Open action and single-choice menus, long-pressed context and edit menus, and selection on text. Android uses drawn interaction menus. |
| `/action` — `ActionPresentationProvider`, `useActionPresentation` | `Alert`, `AlertTextField`, `ActionSheet` and `ShareSheet` shown. No sharing destination is chosen. |
| `@thestralui/glass/native` — `GlassBackdrop`, `BlurTargetContext`, `SystemWindowTint` | A glass panel over the blur target on API 31. The context carries the Android target. Window tint mounts across the native screen with no visible frame of its own. |
| `/native` — `SystemToggle`, `SystemSlider`, `SystemStepper`, `SystemSegmentedControl` | Separate on and off rows, slider and stepper at 5 of 10, middle segment selected. |
| `/native` — `SystemPicker`, `SystemDatePicker`, `SystemColorWell` | Open menu, wheel, inline checkmark and radio choices, expanded date and time, combined wheels, inline date, and closed and expanded color well. Android opens a Material date dialog for inline and wheel date requests. |
| `/native` — `PageIndicator`, `Gauge`, `Chart`, `WebView`, `SystemSymbol` | Regular and compact page indicators, linear, capacity and circular gauges, bar and line charts, local HTML, and three symbols. |
| `/native` — `SwipeActionRow`, `CardInteraction`, `CommandScope`, `ReaderRevealGroup` | Swipe action on iOS and the resting Android swipe-to-dismiss row. Card and command wrappers share the row. Reader grouping wraps the gauges. |
| `/native` — `SystemServiceButton`, `Map`, `LivePhoto` | Sign in with Apple, Wallet and Apple Pay buttons, a fixed map marker, and a local paired still and movie. Android uses fallback labels, a portable map and a poster. |
| `@thestralui/native-nav-theme/stack` — `NavigationStackProvider`, `NavigationStack`, `NavigationBar`, `NavigationToolbar`, `NavigationSearchField`, `NavigationHeaderCircle` | Expo Router stack with standard and large titles, bottom toolbar, focused search field and a separate circular header action. |
| `@thestralui/native-nav-theme/tabs` — `NavigationTabs`, `NavigationAccessoryButton`, `NavigationScrollContent` | Tab bar with badge, separate accessory case and registered list content. The navigation package selects system bars and native tabs on iOS 26 and drawn bars and JS tabs on Android. |
| `thestralui` — `Sheet` with `native`, `Input` | Presented medium (50%), large (100%) and fit-to-content sheets. `TextFieldFocused` shows the focused editor and software keyboard. |

The glass package’s `InputControls` and `InteractionMenu` modules expose the named controls above. Its internal `PresentationSurface` and `PresentationPortal` implement the provider’s fallback dialogs and compact sheets. Only the public `Sheet` API exposes configurable detents. The phone single-select cases are `SystemPickerMenu` and `PopUpButton`. Neither package exports a standalone phone `Select`. The [styled Select’s native option](../../ui/select/src/types.tsx) targets the web.

The remaining runtime exports have no independent system control to capture on these phones.

- Glass behavior, preferences and sizing helpers include `performHaptic`, `requestReaderFocus`, `useMaterialSelectionReveal`, `usePullToRefresh`, `useSystemPreferences`, `useUndoHistory`, `systemColorTokens`, `getMaterialChoiceInsets`, `getMaterialTextFocusInset`, `getMaterialTextPreview`, `minimumControlSize` and `minimumNestedControlSize`.
- The fixtures leave service operations `signInWithApple`, `addWalletPass`, `canMakeApplePayment`, `authorizeApplePayment` and `chooseLivePhoto` inactive.
- `@thestralui/native-nav-theme` supplies `createNativeNavigationTheme`, `getNativeStackScreenOptions`, `getTabScreenOptions` and `useNativeNavigationTheme`. The stack and tabs also expose `usesSystemNavigationBar`, `useNavigationScrollToTop`, `NavigationScrollBottomInset`, `useNavigationStatusBarBackground` and `useNavigationWideLayout` for configuration and state.
- `NavigationScrollGroup`, `NavigationScrollGroups`, `SectionScrollView`, `CollapsingMediaScrollView`, `MediaMosaic` and `DisclosureRows` manage scrolling or lay out caller-supplied content. `NavigationSplitView` and `NavigationSidebar` target wide layouts. The system split view requires iPad.

### Stability and sanity checks

The capture drivers set a 9:41 status bar, check reduced motion and default font scale, disable Android animation scales, use bundled Inter fonts and wait for transitions to settle. The disposable Android overlay disables Wi-Fi before entering demo mode so a late association cannot restore the status icon. On iOS the gradient is drawn before the glass is mounted. Glass and the toolbar wait three seconds for compositing and the styled Toast waits two seconds for its scroll thumb to fade. The date and time fixtures start at the same local wall time on each phone.

The [pngjs comparator](./native/compare.ts) checks full-size PNGs. Any RGBA channel difference greater than 8 counts as a changed pixel. A size mismatch or more than 0.01% changed pixels outside the masks fails the repeat comparison. The simulator can intermittently render the Dynamic Island, so [the mask configuration](./native/config.ts) excludes its 378 × 112 px bounds at (414, 41) on iOS. The clock, radio and battery icons remain checked. The native iOS host also excludes the 432 × 15 px system home indicator at (387, 2583), which intermittently reappears after a picker relaunch. The Map case on both iOS designs excludes three small MapKit label regions. The station name can switch to a BART logo and move the adjacent street label between captures of the same build. A clipped street name at the left edge can also disappear. The marker, surrounding streets and attribution remain visible. The two Android editors without a public `caretHidden` option exclude just the blinking insertion point. NavigationSearchField uses a 5 × 61 px rectangle at (168, 275) and AlertTextField uses 5 × 56 px at (117, 1071).

The [sanity check](./native/sanity.ts) compares the original native PNGs, using the same channel tolerance. It reports glass versus compatibility and glass versus Android for each appearance and the mean of the two appearances. Android is sampled by nearest pixel center at the same relative position on the iOS grid. These are whole-screen percentages, so layout, system bars and the space around a small control all affect the result. The adjacent `sanity.json` also records exact pixel differences without channel tolerance.

Investigate every row below 1% in either iOS appearance. Check the active mode and the state on screen, then inspect which system or fallback view the public API selected. Some system controls retain the same artwork in both modes. Record the reason in [notes.ts](./native/notes.ts) and prefix wrong renders with `Issue: ` so the review flags them.
