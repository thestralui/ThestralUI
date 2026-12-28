import { cpSync } from 'node:fs'
import { basename, join, relative, resolve } from 'node:path'
import { createTestWorkspace } from '../../../../repo/ci/lib/test-workspace'

// The compiler rewrites its inputs. Even the gate's private template is
// shared between workers, so each case needs its own writable app.
export function createFixture() {
  const template = join(__dirname, '..')
  const source = process.env.TEST_INTEGRITY_NEXT_FIXTURE_SOURCE
  if (source) {
    const reports = resolve(source, '../../../../code/test-results/integrity')
    const fixture = relative(reports, template)
    if (!fixture || fixture.startsWith('..') || resolve(template) === resolve(source))
      throw Error('Expected an isolated Next fixture')
  }

  const workspace = createTestWorkspace('next-webpack-', {
    nodeModules: join(source ?? template, '../../../../code/node_modules'),
  })
  try {
    for (const input of [
      'packages',
      'package.json',
      'thestralui.build.ts',
      'thestralui.config.ts',
      'tsconfig.base.json',
      'tsconfig.json',
    ]) {
      cpSync(join(template, input), join(workspace.root, input), {
        recursive: true,
        filter: (file) =>
          !['node_modules', '.turbo', '.thestralui'].includes(basename(file)),
      })
    }
    return workspace
  } catch (error) {
    workspace.dispose()
    throw error
  }
}
