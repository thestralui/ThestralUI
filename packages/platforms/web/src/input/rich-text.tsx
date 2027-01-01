import { useLayoutEffect, useRef } from 'react'
import type {
  RichCommand,
  ShortcutFrameProps,
} from '@thestralui/contracts/input/rich-text'

const shortcuts: Record<string, RichCommand> = {
  b: 'bold',
  i: 'italic',
  u: 'underline',
  k: 'link',
  z: 'undo',
  y: 'redo',
  'shift-z': 'redo',
  'shift-x': 'strike',
  'shift-c': 'code',
  'shift-7': 'orderedList',
  'shift-8': 'unorderedList',
  'shift-.': 'blockquote',
  'alt-1': 'h1',
  'alt-2': 'h2',
  'alt-3': 'h3',
  'alt-4': 'h4',
  'alt-5': 'h5',
  'alt-6': 'h6',
}

// The library attaches its editing surface below EditorContent and ignores
// arbitrary DOM props. Label the actual tab stop, including after recreation.
export function EditorFrame({
  children,
  editor,
  parse,
  editable,
  style,
}: ShortcutFrameProps) {
  const root = useRef<HTMLDivElement>(null)
  const forwarded = useRef<Event | null>(null)
  useLayoutEffect(() => {
    const container = root.current!
    function update() {
      const target = container.querySelector<HTMLElement>('[contenteditable]')
      if (!target) return
      const attrs = {
        role: 'textbox',
        dir: editor.direction,
        id: editor.id,
        'data-testid': editor.testID,
        'aria-multiline': true,
        'aria-disabled': editor.disabled,
        'aria-readonly': editor.readOnly,
        'aria-required': editor.required,
        'aria-label': editor.label,
        'aria-labelledby': editor.labelledBy,
        'aria-describedby': editor.describedBy,
        'aria-invalid': editor.invalid,
        'aria-placeholder': editor.placeholder,
        tabindex: editor.disabled ? -1 : 0,
      }
      for (const [name, value] of Object.entries(attrs)) {
        if (value == null) target.removeAttribute(name)
        else target.setAttribute(name, String(value))
      }
    }
    update()
    const observer = new MutationObserver(update)
    observer.observe(container, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [editor])
  return (
    <div
      ref={root}
      dir={editor.direction}
      style={{ ...style, overflowWrap: 'anywhere' }}
      inert={editor.disabled}
      onKeyDownCapture={(event) => {
        if (
          !editable ||
          !(event.ctrlKey || event.metaKey) ||
          event.nativeEvent.isComposing
        )
          return
        const key =
          event.code === 'Period'
            ? '.'
            : event.code.startsWith('Digit')
              ? event.code.slice(5)
              : event.key.toLowerCase()
        const name = (event.altKey ? 'alt-' : '') + (event.shiftKey ? 'shift-' : '') + key
        // Let the browser perform paste. The engine's own paste-as-text shortcut
        // interprets the plain clipboard string as HTML.
        if (name === 'shift-v') {
          event.stopPropagation()
          return
        }
        const command = shortcuts[name]
        if (!command && name !== 'alt-shift-c' && name !== 'shift-9') return
        event.preventDefault()
        event.stopPropagation()
        if (command) editor.onShortcut(command)
      }}
      onDropCapture={(event) => {
        event.preventDefault()
        event.stopPropagation()
      }}
      onPasteCapture={(event) => {
        if (event.nativeEvent === forwarded.current) return
        event.preventDefault()
        event.stopPropagation()
        if (!editable) return
        const raw = event.clipboardData.getData('text/html')
        const text = event.clipboardData.getData('text/plain')
        const html = raw && parse(raw).html
        if (!html && !text) return
        // Re-enter the editor's normal selection, IME and paste transaction
        // with only safe data. No mutation of the user's clipboard.
        const data = new DataTransfer()
        if (text) data.setData('text/plain', text)
        if (html) data.setData('text/html', html)
        const clean = new ClipboardEvent('paste', {
          bubbles: true,
          cancelable: true,
          clipboardData: data,
        })
        // Firefox creates an empty transfer for synthetic clipboard events.
        if (clean.clipboardData !== data) {
          Object.defineProperty(clean, 'clipboardData', { value: data })
        }
        forwarded.current = clean
        try {
          event.target.dispatchEvent(clean)
        } finally {
          forwarded.current = null
        }
      }}
    >
      {children}
    </div>
  )
}
