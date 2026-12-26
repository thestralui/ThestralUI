/// <reference path="../subset-font.d.ts" />

import { mkdir, readFile, rm, writeFile } from 'fs/promises'
import { basename, join } from 'path'

import subsetFont from 'subset-font'

export async function subset({
  inputFiles,
  characters,
  outputDir,
  targetFormat,
}: {
  outputDir: string
  targetFormat: 'woff2' | 'sfnt' | 'woff' | 'truetype'
  inputFiles: string[]
  characters: string
}): Promise<void> {
  try {
    await rm(outputDir, { recursive: true })
  } catch {
    // The output directory may not exist on the first run.
  }
  await mkdir(outputDir)
  console.info(`Subsetting`, inputFiles)
  await Promise.all(
    inputFiles.map(async (file) => {
      const font = await readFile(file)
      const buffer = await subsetFont(font, characters, {
        targetFormat,
      })
      const fileBaseName = basename(file).replace(/\..*/, '')
      const outPath = join(outputDir, fileBaseName + `.${targetFormat}`)
      await writeFile(outPath, buffer)
    })
  )
}
