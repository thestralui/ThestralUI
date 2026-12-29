#!/usr/bin/env node

import type { CLIResolvedOptions } from '@thestralui/compiler/config'
import fs from 'fs-extra'
import { Project } from 'ts-morph'

import { loadThestralUI } from './utils'

export async function generateTypes(options: CLIResolvedOptions) {
  const types = await getTypes(options)
  await fs.writeJSON(options.paths.types, types, {
    spaces: 2,
  })
}

async function getTypes(options: CLIResolvedOptions) {
  const thestralui = await loadThestralUI(options.thestraluiOptions)

  if (!thestralui) {
    throw new Error(`No thestralui config`)
  }

  const nameToPaths = thestralui.nameToPaths || {}
  const uniqueViewExportingPaths = new Set(
    Object.keys(nameToPaths).map((name) => {
      return `${[...nameToPaths[name]][0]}.ts*`
    })
  )

  const project = new Project({
    compilerOptions: {
      noEmit: false,
      declaration: true,
      emitDeclarationOnly: true,
    },
    skipAddingFilesFromTsConfig: true,
    tsConfigFilePath: options.tsconfigPath,
  })

  const files = project.addSourceFilesAtPaths([...uniqueViewExportingPaths])

  return Object.fromEntries(
    files.flatMap((x) => {
      return [...x.getExportedDeclarations()].map(([k, v]) => {
        return [
          k,
          v[0]
            .getType()
            .getApparentType()
            .getProperties()
            .map((prop) => {
              return [
                prop.getEscapedName(),
                prop.getValueDeclaration()?.getType().getText(),
              ]
            }),
        ]
      })
    })
  )
}
