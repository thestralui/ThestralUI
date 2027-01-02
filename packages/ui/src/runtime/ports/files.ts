import type { FileHost } from '@thestralui/contracts/input/files'

export let files: FileHost | undefined
export function bindFiles(host: FileHost) {
  files = host
}
