import type { ThestralUIBuildOptions } from '@thestralui/compiler/config'

const fixture = process.env.THESTRALUI_ZERO_FIXTURE

// `full` builds the same entry as ordinary compiled ThestralUI with no owned
// artifact. It is the "before" half of the styled-definition scoping probe:
// same lowering, no zero-mode reference erasure.
//
// `global` is the compiled-global-CSS tier: ordinary compiled ThestralUI plus an
// owned outputCSS artifact, from which the build derives THESTRALUI_DID_OUTPUT_CSS.
// It writes to its own path so a zero build and a global build never decide
// what the other's assertions read.
// `rules-full` is the full-driver half of the three-artifact animation
// measurement: the same authored rule module, ordinary compiled ThestralUI, so
// createAnimations and the component animation path stay reachable.
//
// `rules-runtime` is the runtime half of the differential oracle: the same
// authored rule module, ordinary ThestralUI with the compiler switched off, so a
// browser can be asked what each tier computed for one authored tree.
//
// `dom-client` and `dom-tables` are the DOM demotion receipts: both are regular
// full-runtime web clients, and the second one adds the value import of
// @thestralui/core/html that proves the absence check on the first one can fail.
//
// `hydration` is the hydration-premise receipt. It owns no artifact on purpose:
// the client has to generate theme CSS and read it back, which is the only path
// where a server value and a client value can be spelled differently.
const isFullRuntimeProbe =
  fixture === 'full' ||
  fixture === 'rules-full' ||
  fixture === 'rules-runtime' ||
  fixture === 'dom-client' ||
  fixture === 'dom-tables' ||
  fixture === 'hydration'
const isGlobalCSSTier = fixture?.startsWith('global') === true

// The rule fixtures build one authored module at a time, with no island, so the
// enforce and report builds see the identical input and can be compared. `rules`
// enforces; `rules-report` runs the same analysis and exits successfully.
const isRuleFixture = fixture?.startsWith('rules') === true

// `report` is the same preview for the integrations whose entry is not a rule
// module: Next builds one control page under its own page extension and Metro
// builds the control module directly, so neither needs the island loader or the
// artifact an enforcing build owns.
const isReportFixture = fixture === 'report'

export default {
  components: ['thestralui', 'thestralui/tailwind'],
  config:
    fixture === 'rules-motion'
      ? './thestralui.motion.config.ts'
      : fixture === 'global-hydration'
        ? './thestralui.global-hydration.config.ts'
        : './thestralui.config.ts',
  ...(fixture === 'rules-runtime' ? { disableExtraction: true } : {}),
  ...(isReportFixture
    ? { experimental: { zeroRuntime: 'report' as const } }
    : isFullRuntimeProbe
      ? { experimental: {} }
      : isGlobalCSSTier
        ? {
            outputCSS: './.thestralui/global/thestralui-global.css',
            experimental: {},
          }
        : isRuleFixture
          ? // `report` keeps the full runtime and owns no artifact, so it sets no
            // outputCSS: the compiled-global tier is a separate feature and would
            // otherwise require these entries to import an artifact they do not own
            fixture === 'rules-report'
            ? { experimental: { zeroRuntime: 'report' as const } }
            : {
                outputCSS: './.thestralui/zero/thestralui-zero.css',
                experimental: { zeroRuntime: true },
              }
          : {
              outputCSS: './.thestralui/zero/thestralui-zero.css',
              experimental: { zeroRuntime: { islands: ['src/islands/SheetIsland.tsx'] } },
            }),
} satisfies ThestralUIBuildOptions
