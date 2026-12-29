import path from 'node:path'

// helper for webpack exclude specific to thestralui

export const shouldExclude = (filePath: string, projectRoot?: string) => {
  if (
    (projectRoot && filePath.includes(projectRoot) && filePath.endsWith('sx')) ||
    isThestralUIDistJSX(filePath)
  ) {
    return false
  }
  return true
}

function isThestralUIDistJSX(filePath: string) {
  return filePath.includes('/dist/jsx/'.replace(/\//g, path.sep))
}
