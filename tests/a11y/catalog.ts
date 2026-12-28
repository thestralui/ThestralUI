import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { useCases } from '../../apps/harness/src/usecases/index.web'

const root = resolve(__dirname, '../..')
const cases = 'apps/harness/src/usecases'
export const catalog = Object.keys(useCases).map((name) => {
  const path = [
    `${cases}/${name}.web.tsx`,
    `${cases}/${name}.tsx`,
    `apps/harness/src/families/${name}.tsx`,
  ].find((candidate) => existsSync(resolve(root, candidate)))
  return { name, path: path ?? `${cases}/index.web.ts` }
})
