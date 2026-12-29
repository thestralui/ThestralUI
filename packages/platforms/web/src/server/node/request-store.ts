import { cache } from 'react'
import { hasDocument, perDocument } from '../../styling/browserStyles'
import type { GetCSSState } from '../../styling/design-system'

type RuleStore = {
  rules: Record<string, [text: string, rules: string[]]>
  sorted?: string[]
  cursors?: WeakMap<GetCSSState, GetCSSState>
  owner?: number
  nonce?: string
  tags?: Map<string, { text: string; css: string }>
}
const createStore = (): RuleStore => ({ rules: Object.create(null) })
const persistent = perDocument(createStore)
// Island loaders mount in a browser effect. Only full renders collect CSS per request.
const server =
  process.env.THESTRALUI_TARGET === 'web' &&
  process.env.THESTRALUI_RUNTIME !== 'island' &&
  !hasDocument() &&
  (!process.env.IS_STATIC || process.env.IS_STATIC === 'false')
const createRequest = (): RuleStore => ({ ...createStore(), cursors: new WeakMap() })
const requestStore = server ? cache(createRequest) : undefined
const asyncHooks =
  server && typeof process !== 'undefined'
    ? process.getBuiltinModule?.('node:async_hooks')
    : undefined
const requests = asyncHooks && new asyncHooks.AsyncLocalStorage<RuleStore>()
let synchronousRequest: RuleStore | undefined

/**
 * Run one server render and all its CSS extractions together. Classic React
 * DOM streams schedule work in child tasks, so establish the request before
 * calling the renderer. Asynchronous callbacks require Node async context.
 */
export function withCSSRequest<T>(render: () => T): T {
  if (!server) return render()
  if (requests) return requests.run(createRequest(), render)
  const previous = synchronousRequest
  synchronousRequest = createRequest()
  try {
    return render()
  } finally {
    synchronousRequest = previous
  }
}

function currentRequest(write = false) {
  const local = (requests && requests.getStore()) || synchronousRequest
  if (local?.cursors) return local
  if (!requestStore) return
  if (local && (!write || (asyncHooks && local.owner === asyncHooks.executionAsyncId())))
    return local
  // React.cache returns a fresh result on each call outside a request.
  const fromReact = requestStore()
  return fromReact === requestStore() ? fromReact : undefined
}

export function getCSSState(session: GetCSSState): GetCSSState {
  const cursors = server
    ? currentRequest()?.cursors
    : (persistent().cursors ??= new WeakMap())
  // Unscoped callers must not consume another response's cursor.
  if (!cursors) return { static: null }
  let state = cursors.get(session)
  if (!state) {
    state = { static: null }
    cursors.set(session, state)
  }
  return state
}

// Legacy synchronous renderers can extract immediately without a wrapper.
// Never keep their abandoned rules in a process-wide stylesheet.
let transient: RuleStore | undefined
export function ruleStore(write = false) {
  if (!server) return persistent()
  const request = currentRequest(write)
  if (request) return request
  if (requests && asyncHooks) {
    if (!write) return persistent()
    // A child render can inherit a startup buffer. Fork on its first write
    // and release implicit buffers after this turn, even on a long-lived host.
    const local = createStore()
    local.owner = asyncHooks.executionAsyncId()
    requests.enterWith(local)
    setTimeout(() => {
      local.rules = Object.create(null)
      local.sorted = undefined
      local.owner = undefined
      local.nonce = undefined
      local.tags = undefined
    }, 0)
    return local
  }
  if (!transient) {
    transient = createStore()
    queueMicrotask(() => {
      transient = undefined
    })
  }
  return transient
}

export function getStyleNonce(): string {
  return ruleStore().nonce ?? ''
}

export function setNonce(_: string) {
  ruleStore(true).nonce = _
}

export function getRequestTags() {
  if (!server) return
  const request = currentRequest()
  if (request?.cursors) return (request.tags ??= new Map())
}
