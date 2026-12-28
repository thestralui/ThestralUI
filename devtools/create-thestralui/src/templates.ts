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
  url: source || 'https://github.com/roopism/thestralUI.git',
  sshFallback: source ? undefined : 'git@github.com:roopism/thestralUI.git',
  ref: ref || releaseRef || 'main',
}

export type StarterMap = ReturnType<
  typeof import('../../../repo/build/starter-map').starterMap
>

export function createTemplates({ templates, manifests }: StarterMap) {
  function starter(value: string) {
    const { dir, workspaceDirs, patches } = templates[value]
    return {
      value,
      packageManager: 'bun' as const,
      releaseVersion,
      repo: { ...repo, dir },
      workspaceDirs,
      patches,
      manifests,
    }
  }
  return [
    {
      ...starter('remix'),
      title: 'Remix - React Router with Vite',
      extraSteps: starterSteps('To start the Remix development server, run:', ['dev']),
    },
    {
      ...starter('expo-next'),
      title: 'Expo + Next.js - native and server-rendered web apps',
      extraSteps: starterSteps('Start the Next or Expo development server:', [
        'dev:next',
        'dev:expo',
      ]),
    },
  ]
}

export type Template = ReturnType<typeof createTemplates>[number]
