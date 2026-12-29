import { fileURLToPath } from 'node:url'
import type { LoaderContext } from 'webpack'

export const linkedModuleLoaderPath: string =
  'url' in import.meta ? fileURLToPath(import.meta.url) : __filename

export default function linkedModule(
  this: LoaderContext<{ code: string; map: string }>
): void {
  const { code, map } = this.getOptions()
  this.callback(null, code, map)
}
