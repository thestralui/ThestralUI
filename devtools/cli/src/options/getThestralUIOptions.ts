import { readThestralUIOptions } from './readThestralUIOptions'

export async function getThestralUIOptions({
  cwd = '.',
}: {
  cwd?: string
}): Promise<import('@thestralui/compiler/config').ThestralUIOptions> {
  return (await readThestralUIOptions({ cwd })).options
}
