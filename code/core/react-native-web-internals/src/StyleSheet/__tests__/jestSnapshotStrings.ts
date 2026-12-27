import { expect } from 'vitest'

// These upstream suites were recorded with Jest's escapeString setting.
// Keep the same quoting for CSS strings without changing Vitest-native snapshots.
expect.addSnapshotSerializer({
  test: (value) => typeof value === 'string',
  serialize(value, config, indentation, depth, refs, printer) {
    return printer(
      value,
      { ...config, escapeString: true, plugins: [] },
      indentation,
      depth,
      refs
    )
  },
})
