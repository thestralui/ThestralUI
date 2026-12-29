import type { NativeStyleEngine } from 'thestralui/styling'
import * as registry from '@thestralui/nitro-style-engine'

export const nativeEngine = registry as unknown as NativeStyleEngine

export async function waitFrames(count = 1) {
  for (let index = 0; index < count; index++) {
    await new Promise<void>((done) => {
      requestAnimationFrame(() => done())
    })
  }
}

export function createRegistryProbe() {
  const calls = {
    linkCalls: 0,
    applyCalls: 0,
    applyEntries: 0,
    tableCalls: 0,
    tableEntries: 0,
    stateNameCalls: 0,
  }
  const timing = { ms: 0, lastAt: 0 }
  function time(action: () => void) {
    const start = performance.now()
    action()
    timing.lastAt = performance.now()
    timing.ms += timing.lastAt - start
  }
  const engine: NativeStyleEngine = {
    ...nativeEngine,
    link(...args) {
      const linked = nativeEngine.link(...args)
      if (linked) calls.linkCalls++
      return linked
    },
    linkTables(...args) {
      nativeEngine.linkTables(...args)
      calls.linkCalls += args[0].length
    },
    applyViewStates(entries) {
      calls.applyCalls++
      calls.applyEntries += entries.length
      time(() => nativeEngine.applyViewStates(entries))
    },
    setTableState(...args) {
      calls.tableCalls++
      calls.tableEntries++
      time(() => nativeEngine.setTableState(...args))
    },
    setStateName(...args) {
      calls.stateNameCalls++
      time(() => nativeEngine.setStateName(...args))
    },
  }
  return { calls, engine, timing }
}
