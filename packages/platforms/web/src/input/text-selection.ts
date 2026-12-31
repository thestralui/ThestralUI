import { listenForEvents } from './component-events'
type TextField = HTMLInputElement | HTMLTextAreaElement

export function isTextArea(host: TextField) {
  return host.tagName === 'TEXTAREA'
}

export function observeSelection(
  node: TextField,
  onSelectionChange: (event: {
    nativeEvent: { selection: { start: number; end: number } }
  }) => void
) {
  // Browsers dispatch both events for a range, but only selectionchange
  // when the caret moves with an arrow key.
  let previousStart: number | undefined
  let previousEnd: number | undefined
  const handleSelectionChange = () => {
    const start = node.selectionStart
    const end = node.selectionEnd
    if (start == null || end == null) return
    if (previousStart === start && previousEnd === end) return
    previousStart = start
    previousEnd = end
    onSelectionChange({ nativeEvent: { selection: { start, end } } })
  }

  return listenForEvents((listen) => {
    listen(node, 'selectionchange', handleSelectionChange)
    listen(node, 'select', handleSelectionChange)
  })
}

export function applySelection(
  node: TextField | null,
  start: number | undefined,
  end: number | undefined
) {
  // Fields without a text selection API expose null and reject setSelectionRange.
  if (node?.selectionStart != null && start !== undefined && end !== undefined) {
    node.setSelectionRange(start, end)
  }
}
