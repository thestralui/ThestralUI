import { files } from '@thestralui/web/input/files'
import { bindFiles } from '@thestralui/ui/runtime/ports/files'

export function withFiles<T>(component: T): T {
  bindFiles(files)
  return component
}
