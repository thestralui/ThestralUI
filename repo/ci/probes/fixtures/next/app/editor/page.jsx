import { useId } from 'react'
import Editor from './Editor'

export default function EditorPage() {
  const shortcutId = useId()
  return (
    <Editor shortcutId={shortcutId}>
      <kbd id={shortcutId}>Escape</kbd>
    </Editor>
  )
}
