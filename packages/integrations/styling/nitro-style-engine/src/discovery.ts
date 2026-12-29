type FiberRoot = { current?: StyleFiber | null }
type StyleFiber = {
  child: StyleFiber | null
  sibling: StyleFiber | null
  return: StyleFiber | null
  memoizedProps: { style?: object } | null
  stateNode: (FiberRoot & { node?: unknown; canonical?: object }) | null
}

// A ref and the corresponding walked fiber must address the same host.
// Fabric clones its instance on update but preserves the canonical record.
export function hostKey(host: object): object {
  const record = host as {
    __internalInstanceHandle?: StyleFiber
    stateNode?: StyleFiber['stateNode']
  }
  const instance = record.__internalInstanceHandle?.stateNode ?? record.stateNode
  return instance?.canonical ?? host
}

export function createHostDiscovery<State extends object>(
  link: (host: object, state: State) => void,
  schedule: () => void
) {
  const styles = new WeakMap<object, State>()
  const roots = new Set<WeakRef<FiberRoot>>()
  let registered = false
  let pending = false

  function register(style: object, state: State) {
    styles.set(style, state)
    // An unseen style may belong to a second React root mounted later.
    // Keep its first ref so an existing root cannot mask the new one.
    registered = true
  }

  function capture(node: unknown) {
    const fiber = (node as { __internalInstanceHandle?: StyleFiber } | null)
      ?.__internalInstanceHandle
    if (!fiber || typeof WeakRef === 'undefined') return
    let top = fiber
    for (let guard = 0; top.return && guard < 100000; guard++) top = top.return
    const root = top.stateNode
    if (!root || root.current !== top) return
    for (const saved of roots) {
      const candidate = saved.deref()
      if (candidate === root) return
      if (!candidate || candidate.current?.stateNode !== candidate) roots.delete(saved)
    }
    roots.add(new WeakRef(root))
  }

  function mode(): 'discover' | 'ref' {
    if (registered) {
      registered = false
      return 'ref'
    }
    for (const saved of roots) {
      const root = saved.deref()
      if (!root || root.current?.stateNode !== root) {
        roots.delete(saved)
        continue
      }
      if (!pending) {
        pending = true
        schedule()
      }
      return 'discover'
    }
    return 'ref'
  }

  function flush() {
    if (!pending) return
    pending = false
    for (const saved of roots) {
      const root = saved.deref()
      const current = root?.current
      if (!current || current.stateNode !== root) {
        roots.delete(saved)
        continue
      }
      const stack: StyleFiber[] = [current]
      for (let guard = 0; stack.length && guard < 100000; guard++) {
        const fiber = stack.pop()!
        if (fiber.sibling) stack.push(fiber.sibling)
        if (fiber.child) stack.push(fiber.child)
        // Composite fibers may share a registered style. Only Fabric hosts
        // carry the shadow node the registry can update.
        const style = fiber.memoizedProps?.style
        if (!style || !fiber.stateNode?.node) continue
        const state = styles.get(style)
        if (state) link(fiber, state)
      }
    }
  }

  function reset() {
    roots.clear()
    registered = pending = false
  }

  return { register, capture, mode, flush, reset }
}
