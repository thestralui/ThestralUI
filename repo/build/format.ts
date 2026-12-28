import { statSync } from 'node:fs'
import { join } from 'node:path'
import { discoverWorkspaces } from './workspaces'

import pMap from 'p-map'

import { spawnify } from './spawnify'

format()

async function format() {
  const packagePaths = discoverWorkspaces()
  console.info(` formatting: ${packagePaths.map((x) => x.name).join('\n')}`)

  const configPath = join(__dirname, '../..', '.prettierrc')
  const ignorePath = join(__dirname, '../..', '.prettierignore')

  await pMap(
    packagePaths,
    async ({ relativeDir: location }) => {
      if (location.startsWith(`apps/starters`)) {
        return
      }

      const cwd = join(process.cwd(), location)

      try {
        statSync(join(cwd, 'src'))
      } catch {
        return
      }

      try {
        console.info(`Prettying: ${cwd}`)
        await spawnify(
          `prettier --ignore-path ${ignorePath} --config ${configPath} --write src/**/*.{ts,tsx}`,
          {
            cwd,
          }
        )
      } catch (err) {
        console.info(`err`, location, err)
      }
    },
    {
      concurrency: 10,
    }
  )
}
