import { join } from 'node:path'

import type { ThestralUIOptions } from '@thestralui/compiler/config'
import { pathExists, readJSON } from 'fs-extra'

import { getDefaultThestralUIOptions } from './getDefaultThestralUIOptions'

export async function readThestralUIOptions({ cwd = '.' }: { cwd: string }): Promise<{
  exists: boolean
  options: ThestralUIOptions
}> {
  const filePath = join(cwd, 'thestralui.json')

  if (!(await pathExists(filePath))) {
    return {
      exists: false,
      options: await getDefaultThestralUIOptions({ cwd }),
    }
  }

  try {
    const options = (await readJSON(filePath)) as ThestralUIOptions

    if (!Array.isArray(options.components)) {
      throw new Error(`Invalid components: not string[]`)
    }

    return {
      exists: true,
      options: {
        ...(!options.config && (await getDefaultThestralUIOptions({ cwd }))),
        ...options,
      },
    }
  } catch (err: any) {
    console.error(`Error reading thestralui.json: ${err.message} ${err.stack}`)

    return {
      exists: false,
      options: await getDefaultThestralUIOptions({ cwd }),
    }
  }
}
