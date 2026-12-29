import { simpleHash } from '../../../core/src/style/hash'
import { type StyleObject } from '../../../core/src/style/to-css/types'
import {
  directStyleSignature,
  sharedProperty,
  emitAtomicSlot,
  type AtomicSlotEntry,
  type SlotIdentity,
} from '../../../core/src/style/to-css/atomicRules'
export {
  getShortProp,
  type AtomicSlotEntry,
  type SlotIdentity,
} from '../../../core/src/style/to-css/atomicRules'

// outputCSS owns only config rules, so a compiled build keeps runtime CSS. a
// zero-runtime island is the one component runtime whose artifact holds every
// provable rule: unproven values render inline and nothing is generated here
export const canGenerateCSS =
  process.env.THESTRALUI_TARGET === 'web' && process.env.THESTRALUI_RUNTIME !== 'island'

export type DirectAtomicState = {
  classNames: Record<string, string>
  flatAtomics?: Map<string, StyleObject>
}

export function createAtomicSlotCache() {
  if (process.env.THESTRALUI_RUNTIME === 'island') return

  // atomic key -> signature -> identity. two levels so a pass never builds and
  // hashes one long combined key per slot
  const slotIdentities = new Map<string, Map<string, SlotIdentity>>()
  let slotIdentityCount = 0

  function buildAtomicSlotCSS(
    atomicKey: string,
    entries: readonly AtomicSlotEntry[],
    signature: string
  ): SlotIdentity {
    let bySignature = slotIdentities.get(atomicKey)
    if (!bySignature) slotIdentities.set(atomicKey, (bySignature = new Map()))
    const known = bySignature.get(signature)
    if (known) return known

    const hash = simpleHash(signature, 'strict') || '0'
    const built = emitAtomicSlot(atomicKey, entries, hash)
    if (slotIdentityCount > 10_000) {
      slotIdentities.clear()
      slotIdentityCount = 0
      slotIdentities.set(atomicKey, (bySignature = new Map()))
    }
    slotIdentityCount++
    bySignature.set(signature, built)
    return built
  }

  function register(
    state: DirectAtomicState,
    atomicKey: string,
    entries: readonly AtomicSlotEntry[],
    normalize: (value: any, property: string) => any
  ) {
    let signature = ''
    for (let index = 0; index < entries.length; index++) {
      const entry = entries[index]
      entry[1] = normalize(entry[1], entry[0])
      signature += directStyleSignature(
        entry[0],
        entry[1],
        `${entry[3]}\u001d${entry[7]! >> 5}`
      )
    }
    const built = buildAtomicSlotCSS(atomicKey, entries, signature)
    const styleObject = (built[3] ||= [
      sharedProperty(entries) ?? atomicKey,
      built[2],
      built[0],
      undefined,
      built[1],
    ]) as StyleObject
    ;(state.flatAtomics ||= new Map()).set(atomicKey, styleObject)
    state.classNames[atomicKey] = built[0]
  }

  return { buildAtomicSlotCSS, register }
}
