import { mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { thestraluiPlugin } from '@thestralui/vite-plugin'
import { mergeConfig } from 'vitest/config'
import { getConfig } from './getConfig'

// Static tests import freshly compiled bundles. Allow only this run's private
// workspace alongside the repository, never the entire system temp directory.
const scratch = mkdtempSync(join(realpathSync(tmpdir()), 'static-tests-'))
process.once('exit', () =>
  rmSync(scratch, { recursive: true, force: true, maxRetries: 3 })
)

export default mergeConfig(getConfig(thestraluiPlugin), {
  server: { fs: { allow: [resolve(__dirname, '../../../..'), scratch] } },
  test: { env: { TMPDIR: scratch, TEMP: scratch, TMP: scratch } },
})
