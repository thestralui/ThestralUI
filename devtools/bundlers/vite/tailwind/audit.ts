import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { __unstable__loadDesignSystem } from 'tailwindcss'

export async function loadAuditDesignSystem(
  repositoryRoot: string
): ReturnType<typeof __unstable__loadDesignSystem> {
  const themePath = path.join(repositoryRoot, 'node_modules/tailwindcss/theme.css')
  const theme = await readFile(themePath, 'utf8')
  return __unstable__loadDesignSystem(`${theme}\n@tailwind utilities;`)
}
