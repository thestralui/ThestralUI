// the agent brief for setting thestralui up in a project that has never had it.
// `thestralui migrate --from v2` is the sibling for projects that already run v2.
//
// both are printed by the cli rather than kept only in docs so that whatever
// version a user installs describes itself, instead of an agent reading a docs
// page written against a different release.

import { resolveStyleValueSyntax } from './resolve-style-value-syntax'

export { resolveStyleValueSyntax }

export function printSetupPrompt(syntax?: 'string' | 'object' | 'both') {
  if (syntax) {
    process.stdout.write(getSetupPrompt(syntax))
    return
  }
  if (!process.stdin.isTTY) {
    process.stdout.write(getSetupPrompt('both'))
    return
  }
  resolveStyleValueSyntax().then((chosen) => {
    process.stdout.write(getSetupPrompt(chosen))
  })
}

export function getSetupPrompt(syntax: 'string' | 'object' | 'both' = 'both') {
  const styleExample =
    syntax === 'string'
      ? '```tsx\n<View bg="background hover:background-hover" p="4 sm:6" />\n```'
      : syntax === 'object'
        ? "```tsx\n<View bg={{ default: 'background', hover: 'background-hover' }} p={{ default: '4', sm: '6' }} />\n```"
        : `\`\`\`tsx
// string form
<View bg="background hover:background-hover" p="4 sm:6" />

// object form
<View bg={{ default: 'background', hover: 'background-hover' }} p={{ default: '4', sm: '6' }} />
\`\`\``

  return `You are adding ThestralUI v3 to a project that does not use it yet.

Work like a careful coding agent:

- Read the project first: package manager, bundler, framework, TypeScript config,
  and whether it targets web, native, or both. Every choice below depends on it.
- Make the smallest install that actually runs, then verify it before adding more.
- Do not restyle existing components as part of setup.
- Do not publish packages, rotate secrets, or change production infrastructure.
- Stop and report if a step cannot be completed rather than guessing around it.

## 1. Check the baseline

ThestralUI v3 requires React 19+, TypeScript 5+, and, for native apps, React Native
0.81+ with the New Architecture enabled. Web-only apps have no React Native
version requirement. If the project is below any of these, say so and stop.

## 2. Install

ThestralUI v3 is currently a beta on the \`beta\` dist-tag. Resolve it once and pin
every package to the same version, because a mixed install silently produces two
copies of the runtime and styles that do nothing.

\`\`\`bash
V=$(npm view @thestralui/thestralui@beta version)
npm i --save-exact thestralui@npm:@thestralui/thestralui@$V
\`\`\`

Import styling primitives from \`thestralui/styling\` when you need only the styling engine.

## 3. Create the config

\`\`\`tsx
// thestralui.config.ts
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI } from 'thestralui'

export const config = createThestralUI(defaultConfig)

type AppConfig = typeof config

declare module 'thestralui' {
  interface ThestralUICustomConfig extends AppConfig {}
}
\`\`\`

Config v6 supplies CSS animations on web and Reanimated on native. Install
\`react-native-reanimated@4.7.1\` and \`react-native-worklets@0.13.0\` in native apps.
In bare React Native, put \`react-native-worklets/plugin\` last in Babel's plugins.
Expo's Babel preset adds it automatically. Rebuild the native app after installation.
To override the driver, pass a driver object from \`thestralui/animations/css\`,
\`thestralui/animations/rn\`, \`thestralui/animations/reanimated\` or \`thestralui/animations/motion\`.
For Motion on web, install \`@thestralui/motion\` and \`motion\`. Use
\`import * as motion from '@thestralui/motion'\` and import \`setupMotion\`
from \`thestralui/animations/motion\`. Call \`setupMotion(motion)\` in each web
runtime, including SSR, before creating the config. Keep this import and
registration out of the native config.
V3 uses static themes or the recipe API in \`@thestralui/themes/builder\`.

## 4. Wrap the app

\`\`\`tsx
import { ThestralUIProvider, View } from 'thestralui'
import { config } from './thestralui.config'

export default function App() {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <View w={200} h={200} bg="background" />
    </ThestralUIProvider>
  )
}
\`\`\`

## 5. Wire the bundler

Add the adapter for the bundler this project actually uses, and no others:

- Vite: \`@thestralui/vite-plugin\`, or \`@thestralui/cli/vite\`
- Metro: \`@thestralui/metro-plugin\`, or \`@thestralui/cli/metro\`
- Next.js with webpack: configure \`thestralui-loader\` in next.config.mjs.
  Use \`thestralui/theme-persistence\` for the theme preference. With the Pages Router,
  run the initial theme script before hydration. In the App Router, mount the provider
  in a client component inside the root layout.
- Turbopack: the \`thestralui build\` precompile step

There is no Webpack plugin in v3.

The compiler is an optimization, not a requirement. If wiring it is not
straightforward, skip it, note that you skipped it, and confirm the app runs
first.

## 6. Write styles the v3 way

This is the part most likely to be written as if it were v2. In v3, token and
theme names are bare, and conditions are flat clauses inside the value:

${styleExample}

- No \`$\` sigils: \`bg="background"\`, not \`bg="$background"\`.
- No condition objects: there is no \`hoverStyle={{ ... }}\` and no \`$sm={{ ... }}\`.
- Modifiers chain left to right and read as prefixes: \`hover:sm:small\`.
- Clauses work on variant props too, not just style props, so
  \`size="lg sm:sm"\` selects a different variant value per condition.
- When two clauses both apply, the winner is decided by specificity, not by
  source order: first by platform (\`ios:\` beats \`native:\` beats unprefixed),
  then by how many conditions the clause carries, then by category
  (media < container < theme < group < state). Writing a clause later in the
  string does not make it win.
- A chain is capped at five distinct non-platform conditions.

## 7. Verify before reporting success

\`\`\`bash
npx thestralui check --strict
\`\`\`

\`thestralui check --strict\` reports version mismatches, duplicate installs, lockfile
problems, a missing config, and any v2 style syntax left in source. Then run the
project's own typecheck and build, and start the app and confirm a ThestralUI
component renders with its styles applied. A passing typecheck is not sufficient:
single-token values are checked when \`settings.allowedStyleValues\` is enabled,
but conditional payloads also need the strict checker.

## 8. Give the agent the project's own vocabulary

Once the app runs, generate a description of this project's actual tokens,
themes, and components so later prompts do not guess at them:

\`\`\`bash
npx thestralui generate-prompt
\`\`\`

That writes \`thestralui-prompt.md\`. Keep it in the repo and regenerate it when the
config changes.
`
}
