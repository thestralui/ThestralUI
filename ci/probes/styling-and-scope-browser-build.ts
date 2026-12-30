// The strict zero compiler requires interactive controls to live in a full-runtime island.
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, symlink, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'

export async function buildBrowserPages(root: string) {
  const fixture = resolve('tests/consumers/zero-runtime')
  for (const file of [
    'tsconfig.json',
    'vite.config.mts',
    'thestralui.config.ts',
    'package.json',
    'index.html',
    'src/main.tsx',
    'scripts/generate-differential-tree.mjs',
    'fixtures/differential-corpus.mjs',
  ]) {
    await mkdir(dirname(join(root, file)), { recursive: true })
    await copyFile(join(fixture, file), join(root, file))
  }
  await symlink(resolve('node_modules'), join(root, 'node_modules'), 'dir')
  await copyFile(join(fixture, 'thestralui.build.ts'), join(root, 'fixture.build.ts'))
  const sources = resolve('ci/probes/fixtures/styling-and-scope-browser')
  for (const [from, to] of [
    ['ButtonIsland.tsx', 'src/islands/ButtonIsland.tsx'],
    ['controls.tsx', 'src/rules/styling-and-scope-controls.tsx'],
  ]) {
    await mkdir(dirname(join(root, to)), { recursive: true })
    await copyFile(join(sources, from), join(root, to))
  }
  await writeFile(
    join(root, 'src/rules/controls.tsx'),
    `
    import { createRoot } from 'react-dom/client'
    import config from '../../thestralui.config'
    import { Controls } from './styling-and-scope-controls'
    createRoot(document.getElementById('root')).render(<Controls config={config} />)
  `
  )
  await writeFile(
    join(root, 'thestralui.build.ts'),
    `
    import config from './fixture.build'
    export default process.env.THESTRALUI_ZERO_FIXTURE === 'zero' ? {
      ...config, experimental: { zeroRuntime: { islands: ['src/islands/ButtonIsland.tsx'] } },
    } : config
  `
  )
  await writeFile(
    join(root, 'src/App.tsx'),
    `
    import { Theme } from 'thestralui'
    import ButtonIsland from '../.thestralui/zero/ButtonIsland.loader'
    export function App() {
      return <Theme name="light"><ButtonIsland /></Theme>
    }
  `
  )
  await writeFile(
    join(root, 'vite.layered.mts'),
    `
    import base from './vite.config.mts'
    import { thestraluiPlugin } from '@thestralui/vite-plugin/tailwind'
    export default { ...base, plugins: [thestraluiPlugin()] }
  `
  )
  for (const [mode, out] of [
    ['zero', 'standalone'],
    ['rules-full', 'controls'],
    ['rules-full', 'layered'],
  ]) {
    const config = out === 'layered' ? 'vite.layered.mts' : 'vite.config.mts'
    execFileSync(
      'node',
      [
        resolve('node_modules/vite/bin/vite.js'),
        'build',
        '--config',
        config,
        '--outDir',
        out,
      ],
      {
        cwd: root,
        env: {
          ...process.env,
          THESTRALUI_ZERO_FIXTURE: mode,
          THESTRALUI_ZERO_RULE: 'controls',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    )
  }
}
