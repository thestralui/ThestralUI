import {
  parseFlatValueChecked,
  parseFlatValueProduction,
  type ParsedFlatValue,
} from './flatScanner'
export * from './flatScanner'

const parsedValues = new Map<string, ParsedFlatValue>()
const parsedValuesLimit = 4096

export function parseFlatValue(source: string): ParsedFlatValue {
  const known = parsedValues.get(source)
  if (known) return known

  const context =
    process.env.NODE_ENV === 'production'
      ? parseFlatValueProduction(source)
      : parseFlatValueChecked(source)
  // evict one at a time in insertion order: clearing the whole map makes an app
  // with more distinct values than the limit re-scan nearly every one per render
  if (parsedValues.size >= parsedValuesLimit) {
    parsedValues.delete(parsedValues.keys().next().value!)
  }
  parsedValues.set(source, context)
  return context
}
