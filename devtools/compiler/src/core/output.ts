import type { ResolvedModuleId, SourceSpan } from './contracts'

export interface SourceEdit {
  /** UTF-16 source-string index, inclusive. */
  start: number
  /** UTF-16 source-string index, exclusive. Equal to start for an insertion. */
  end: number
  content: string
  origin: SourceSpan
}

export interface CompilerSourceMap {
  version: 3
  file?: string
  names: readonly string[]
  sources: readonly (string | null)[]
  sourcesContent: readonly (string | null)[]
  mappings: string
}

export interface AppliedLoweredModule {
  changed: boolean
  code: string
  map: CompilerSourceMap | null
}

export interface ApplicableLoweredModulePlan {
  id: ResolvedModuleId
  sourceHash: string
  edits: readonly SourceEdit[]
}

function compareEdits(
  left: SourceEdit & { index: number },
  right: SourceEdit & { index: number }
): number {
  return left.start - right.start || left.end - right.end || left.index - right.index
}

export function validateSourceEdits(source: string, edits: readonly SourceEdit[]): void {
  orderedSourceEdits(source, edits)
}

export function orderedSourceEdits(source: string, edits: readonly SourceEdit[]) {
  const sorted = edits.map((edit, index) => ({ ...edit, index })).sort(compareEdits)
  let previousEnd = 0
  for (const edit of sorted) {
    if (
      !Number.isInteger(edit.start) ||
      !Number.isInteger(edit.end) ||
      edit.start < 0 ||
      edit.end < edit.start ||
      edit.end > source.length
    ) {
      throw new Error(`Invalid UTF-16 source edit [${edit.start}, ${edit.end})`)
    }
    if (edit.start < previousEnd) {
      throw new Error(`Overlapping UTF-16 source edit at ${edit.start}`)
    }
    previousEnd = Math.max(previousEnd, edit.end)
  }
  return sorted
}
