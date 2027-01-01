import { useEffect, useRef } from 'react'
import type { FileHost, PickResult } from '@thestralui/contracts/input/files'

let serial = 0
function readFiles(list: FileList | null): PickResult {
  if (!list?.length) return { status: 'cancelled' }
  return {
    status: 'picked',
    assets: Array.from(list, (file) => {
      const type = file.type.toLowerCase()
      return {
        source: 'web',
        file,
        id: 'web-' + ++serial,
        name: file.name,
        bytes: file.size,
        mimeType: type || null,
        kind: type.startsWith('image/')
          ? 'image'
          : type.startsWith('video/')
            ? 'video'
            : 'file',
      }
    }),
  }
}

const Input: FileHost['Input'] = ({ bind, begin, testID, ...props }) => {
  const input = useRef<HTMLInputElement>(null)
  const finish = useRef<((result: PickResult) => void) | undefined>(undefined)
  useEffect(() => {
    const node = input.current!
    function cancel() {
      finish.current?.({ status: 'cancelled' })
      finish.current = undefined
    }
    node.addEventListener('cancel', cancel)
    return () => {
      node.removeEventListener('cancel', cancel)
      cancel()
    }
  }, [])
  return (
    <input
      {...props}
      type="file"
      data-testid={testID}
      style={{
        display: props.hidden ? 'none' : undefined,
        maxWidth: '100%',
        font: 'inherit',
        color: 'inherit',
      }}
      ref={(node) => {
        input.current = node
        bind(node)
      }}
      onClick={(event) => {
        if (
          !begin(
            () =>
              new Promise((resolve) => {
                finish.current = resolve
              })
          )
        )
          event.preventDefault()
      }}
      onChange={(event) => {
        const result = readFiles(event.currentTarget.files)
        event.currentTarget.value = ''
        if (finish.current) finish.current(result)
        else begin(() => Promise.resolve(result))
        finish.current = undefined
      }}
    />
  )
}

const listen: FileHost['listen'] = (target, hover, drop) => {
  const node = target as HTMLElement
  const win = node.ownerDocument.defaultView!
  let depth = 0
  const clear = () => {
    depth = 0
    hover(false)
  }
  function fileDrag(event: DragEvent) {
    return event.dataTransfer?.types.includes('Files')
  }
  function enter(event: DragEvent) {
    if (!fileDrag(event)) return
    event.preventDefault()
    if (++depth === 1) hover(true)
  }
  function over(event: DragEvent) {
    if (!fileDrag(event)) return
    event.preventDefault()
    event.dataTransfer!.dropEffect = 'copy'
  }
  function leave() {
    if (depth && !--depth) clear()
  }
  function accept(event: DragEvent) {
    if (!fileDrag(event)) return
    event.preventDefault()
    event.stopPropagation()
    clear()
    const transfer = event.dataTransfer!
    try {
      const directory = Array.from(transfer.items ?? []).some(
        (item) => item.webkitGetAsEntry?.()?.isDirectory
      )
      drop(
        directory
          ? { status: 'error', error: { code: 'type' } }
          : readFiles(transfer.files)
      )
    } catch {
      drop({ status: 'error', error: { code: 'read' } })
    }
  }
  function escape(event: KeyboardEvent) {
    if (event.key === 'Escape') clear()
  }
  node.addEventListener('dragenter', enter)
  node.addEventListener('dragover', over)
  node.addEventListener('dragleave', leave)
  node.addEventListener('drop', accept)
  win.addEventListener('drop', clear)
  win.addEventListener('blur', clear)
  win.addEventListener('dragend', clear)
  win.addEventListener('keydown', escape)
  return () => {
    node.removeEventListener('dragenter', enter)
    node.removeEventListener('dragover', over)
    node.removeEventListener('dragleave', leave)
    node.removeEventListener('drop', accept)
    win.removeEventListener('drop', clear)
    win.removeEventListener('blur', clear)
    win.removeEventListener('dragend', clear)
    win.removeEventListener('keydown', escape)
  }
}

export const files: FileHost = {
  Input,
  listen,
  containsFocus(event) {
    const { currentTarget, relatedTarget } = event as FocusEvent
    return (
      relatedTarget instanceof Node && (currentTarget as Node).contains(relatedTarget)
    )
  },
  preview(file, update) {
    const url = URL.createObjectURL(file)
    update(url)
    return () => URL.revokeObjectURL(url)
  },
}
