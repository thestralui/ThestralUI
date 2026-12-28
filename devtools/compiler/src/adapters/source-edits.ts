import {
  GenMapping,
  addSegment,
  setSourceContent,
  toEncodedMap,
} from '@jridgewell/gen-mapping'
import MagicString from 'magic-string'

import type { ResolvedModuleId } from '../core/contracts'
import {
  orderedSourceEdits,
  type AppliedLoweredModule,
  type CompilerSourceMap,
  type SourceEdit,
} from '../core/output'

interface Position {
  line: number
  column: number
}

function sourcePositions(source: string): Position[] {
  const positions: Position[] = new Array(source.length + 1)
  let line = 0
  let column = 0
  for (let index = 0; index <= source.length; index++) {
    positions[index] = { line, column }
    if (index === source.length) break
    if (source.charCodeAt(index) === 10) {
      line++
      column = 0
    } else {
      column++
    }
  }
  return positions
}

function mappedSourceMap(
  source: string,
  id: ResolvedModuleId,
  edits: readonly (SourceEdit & { index: number })[]
): CompilerSourceMap {
  const map = new GenMapping()
  setSourceContent(map, id, source)
  const positions = sourcePositions(source)
  let generatedLine = 0
  let generatedColumn = 0
  let sourceCursor = 0

  const emit = (content: string, sourceStart: number, sourceEnd: number) => {
    const available = Math.max(1, sourceEnd - sourceStart)
    for (let offset = 0; offset < content.length; offset++) {
      const originalIndex = Math.min(sourceStart + offset, sourceStart + available - 1)
      const original = positions[originalIndex]!
      addSegment(map, generatedLine, generatedColumn, id, original.line, original.column)
      if (content.charCodeAt(offset) === 10) {
        generatedLine++
        generatedColumn = 0
      } else {
        generatedColumn++
      }
    }
  }

  for (const edit of edits) {
    emit(source.slice(sourceCursor, edit.start), sourceCursor, edit.start)
    if (edit.origin.id !== id) {
      throw new Error(`Source edit for ${id} must use a local mapping origin`)
    }
    emit(
      edit.content,
      edit.origin.start,
      edit.start === edit.end ? edit.origin.start + 1 : edit.origin.end
    )
    sourceCursor = edit.end
  }
  emit(source.slice(sourceCursor), sourceCursor, source.length)
  const encoded = toEncodedMap(map)
  return {
    version: 3,
    file: encoded.file ?? undefined,
    names: encoded.names,
    sources: encoded.sources,
    sourcesContent: encoded.sourcesContent ?? [source],
    mappings: encoded.mappings,
  }
}

/** Apply validated UTF-16 edits and map every generated segment to its source. */
export function applySourceEdits(
  source: string,
  id: ResolvedModuleId,
  edits: readonly SourceEdit[]
): AppliedLoweredModule {
  if (edits.length === 0) return { changed: false, code: source, map: null }
  const sorted = orderedSourceEdits(source, edits)
  const output = new MagicString(source)
  for (const edit of sorted) {
    if (edit.start === edit.end) {
      output.appendLeft(edit.start, edit.content)
    } else {
      output.overwrite(edit.start, edit.end, edit.content)
    }
  }
  return {
    changed: true,
    code: output.toString(),
    map: mappedSourceMap(source, id, sorted),
  }
}
