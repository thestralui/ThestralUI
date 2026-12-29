import type { ThestralUIOptions } from '@thestralui/compiler/config'

import { getDefaultThestralUIConfigPath } from './getThestralUIDefaultPath'

export async function getDefaultThestralUIOptions({
  cwd = '.',
}: {
  cwd: string
}): Promise<ThestralUIOptions> {
  return {
    platform: 'native',
    components: ['thestralui'],
    config: await getDefaultThestralUIConfigPath({ cwd }),
  }
}
