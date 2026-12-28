import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { starterSteps } from './steps/instructions'

// Read the installed manifest because release packing stamps it after the CLI is built.
export const packageJson = JSON.parse(
  readFileSync(join(__dirname, '../package.json'), 'utf8')
) as { version: string; releaseSourceCommit?: string }
const source = process.env.THESTRALUI_STARTER_SOURCE
const ref = process.env.THESTRALUI_STARTER_REF
const releaseRef = !source && !ref ? packageJson.releaseSourceCommit : undefined
const releaseVersion = releaseRef ? packageJson.version : undefined
const repo = {
  url: source || 'https://github.com/thestralui/ThestralUI.git',
  sshFallback: source ? undefined : 'git@github.com:thestralui/ThestralUI.git',
  ref: ref || releaseRef || 'main',
}

export const templates = [
  {
    title: 'Remix - React Router with Vite',
    value: 'remix',
    packageManager: 'bun' as const,
    releaseVersion,
    repo: { ...repo, dir: 'code/starters/remix' },
    extraSteps: starterSteps('To start the Remix development server, run:', ['dev']),
  },
  {
    title: 'Expo + Next.js - native and server-rendered web apps',
    value: 'expo-next',
    packageManager: 'bun' as const,
    releaseVersion,
    repo: { ...repo, dir: 'code/starters/monorepos/expo-next' },
    workspaceDirs: ['apps/expo', 'apps/next', 'packages/design'],
    patches: [
      'patches/react-native-asset-utils@0.88.0.patch',
      'patches/expo-modules-core@58.0.22.patch',
    ],
    extraSteps: starterSteps('Start the Next or Expo development server:', [
      'dev:next',
      'dev:expo',
    ]),
  },
]
