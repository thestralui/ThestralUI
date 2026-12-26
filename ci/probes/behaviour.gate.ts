import { execFileSync } from 'node:child_process'
import { access } from 'node:fs/promises'
import { join } from 'node:path'
import type { Gate } from './run'

const suites = {
  web: ['RuntimeCleanup', 'CombinedFormScreen', 'StateOwnership', 'HostPassthrough'],
  native: ['Toast', 'CombinedFormScreen', 'StateOwnership', 'HostPassthrough'],
}

export default {
  name: 'behaviour',
  description:
    'Exercise cleanup, interaction, ownership and host contracts on web and native renderers.',
  async run() {
    const cwd = join(process.cwd(), 'code/ui/components-test')
    for (const [target, names] of Object.entries(suites)) {
      const files = names.map((name) => `${name}.${target}.test.tsx`)
      // Vitest accepts several filters even if one of the named suites was deleted.
      await Promise.all(files.map((file) => access(join(cwd, file))))
      execFileSync(
        'bun',
        [
          'x',
          '--no-install',
          'vitest',
          'run',
          '--config',
          '../../packages/vite-plugin-internal/src/vite.config.ts',
          ...files,
        ],
        {
          cwd,
          stdio: 'inherit',
          env: {
            ...process.env,
            THESTRALUI_TARGET: target,
            ...(target === 'web' && {
              TEST_ENVIRONMENT: 'jsdom',
              DISABLE_REACT_NATIVE: '1',
            }),
          },
        }
      )
    }
    const notes = ['Web and native contract suites passed, including seeded regressions.']
    const project = process.env.BROWSER_BEHAVIOUR_PROJECT
    if (project) {
      execFileSync(
        'bun',
        [
          'run',
          'test:behaviour:browsers',
          ...(project === 'all' ? [] : ['--project', project]),
        ],
        { cwd: join(process.cwd(), 'code/test-app'), stdio: 'inherit' }
      )
      notes.push(`Headless Playwright contracts passed (${project}).`)
    } else {
      notes.push(
        'Browser contracts run in the provisioned CI job. Set BROWSER_BEHAVIOUR_PROJECT to chromium, webkit, firefox or all on a browser host.'
      )
    }
    return {
      violations: [],
      notes,
    }
  },
} satisfies Gate
