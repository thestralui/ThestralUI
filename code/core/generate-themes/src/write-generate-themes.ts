import * as fs from 'fs-extra'

import type { generateThemes } from './generate-themes'

export async function writeGeneratedThemes(
  thestraluiDotDir: string,
  outPath: string,
  generatedOutput: Awaited<ReturnType<typeof generateThemes>>
) {
  if (!generatedOutput) return

  const { generated } = generatedOutput

  if (process.env.DEBUG === 'thestralui') {
    console.info(`Generated themes:`, JSON.stringify(generatedOutput, null, 2))
  }

  // Skip writing if contents are unchanged
  const existingContent = await fs.readFile(outPath, 'utf-8').catch(() => null)
  if (existingContent === generated) {
    return
  }

  await fs.writeFile(outPath, generated)
}
