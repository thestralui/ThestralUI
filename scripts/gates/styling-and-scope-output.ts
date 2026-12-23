import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

export const editions = ['v6', 'v5', 'v5-subtle'] as const

export function emit(mode: 'artifact' | 'parity' | 'layer', source: string, layer = '') {
  return execFileSync(
    process.execPath,
    [resolve(import.meta.dir, 'styling-and-scope-emit.ts'), mode, source],
    {
      env: {
        ...process.env,
        NODE_ENV: 'production',
        THESTRALUI_TARGET: 'web',
        THESTRALUI_CSS_LAYER: layer,
        THESTRALUI_DID_OUTPUT_CSS: '',
        THESTRALUI_DOES_SSR_CSS: '',
        THESTRALUI_CSS_VARIABLE_PREFIX: '',
        VITE_ENVIRONMENT: 'server',
      },
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    }
  )
}
