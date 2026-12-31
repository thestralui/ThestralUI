import { perDocument } from '../../styling/browserStyles'
import type { GetCSSState } from '../../styling/design-system'

export type RuleStore = {
  rules: Record<string, [text: string, rules: string[]]>
  sorted?: string[]
  cursors?: WeakMap<GetCSSState, GetCSSState>
  owner?: number
  nonce?: string
  tags?: Map<string, { text: string; css: string }>
}

// Browser clients keep their rules and extraction cursors with the document.
// Only a server renderer can establish an asynchronous response scope.
export const ruleStore = perDocument<RuleStore>(() => ({ rules: Object.create(null) }))

export function withCSSRequest<T>(render: () => T): T {
  return render()
}

export function getCSSState(
  session: GetCSSState,
  cursors = (ruleStore().cursors ??= new WeakMap<GetCSSState, GetCSSState>())
): GetCSSState {
  let state = cursors.get(session)
  if (!state) {
    state = { static: null }
    cursors.set(session, state)
  }
  return state
}

export function getStyleNonce(): string {
  return ruleStore().nonce ?? ''
}

export function setNonce(value: string) {
  ruleStore().nonce = value
}

export function getRequestTags() {
  return undefined
}
