import type { RefObject } from 'react'

const keyboardFocus: FocusOptions & { focusVisible: boolean } = { focusVisible: true }

type FocusTarget = ParentNode & HTMLOrSVGElement & { closest(selector: string): unknown }

export function isConnected(node: FocusTarget) {
  return node.isConnected
}

export function shouldRestore(node: FocusTarget) {
  const doc = node.ownerDocument
  return (
    !node.isConnected && !!doc && (!doc.activeElement || doc.activeElement === doc.body)
  )
}

export function containsTarget(group: FocusTarget, target: unknown) {
  return group.contains(target as Parameters<ParentNode['contains']>[0])
}

export function focusButton(node: NonNullable<ParentNode['parentElement']>) {
  if (node.matches('button')) node.focus({ preventScroll: true })
}

export function editsText(target: unknown) {
  const host = target as NonNullable<ParentNode['parentElement']>
  return host.isContentEditable || !!host.closest('input,textarea,select')
}

export function activeElement(node: FocusTarget) {
  const root = node.getRootNode()
  return 'activeElement' in root ? root.activeElement : null
}

export function focusFirst(
  candidates: ({ ref: RefObject<FocusTarget | null> } | undefined)[],
  options: FocusOptions = keyboardFocus
) {
  for (const item of candidates) {
    const candidate = item?.ref.current
    if (
      !candidate ||
      !candidate.isConnected ||
      candidate.closest(
        '[hidden],[inert],[aria-hidden="true"],[aria-disabled="true"],:disabled'
      )
    )
      continue
    const previous = activeElement(candidate)
    if (candidate === previous) return
    candidate.focus(options)
    if (activeElement(candidate) !== previous) return
  }
}

export function tabDirection(node: { closest(selector: string): ParentNode | null }) {
  const tabList = node.closest('[role="tablist"]')
  if (!tabList || !('tagName' in tabList) || !tabList.ownerDocument) return
  const view = tabList.ownerDocument.defaultView
  if (view && tabList instanceof view.Element)
    return view.getComputedStyle(tabList).direction
}
