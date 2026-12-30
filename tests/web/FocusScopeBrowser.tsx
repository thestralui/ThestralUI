import { createThestralUI } from 'thestralui/styling'
import { FocusGuards } from 'thestralui/unstyled'
import {
  FocusScope,
  FocusScopeController,
  type FocusScopeProps,
} from 'thestralui/unstyled'
import { createPortal, flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

createThestralUI({})

const host = document.createElement('div')
host.tabIndex = -1
document.body.append(host)
const root = createRoot(host)
const opener = document.createElement('input')
opener.value = 'Document title'
host.before(opener)
const outside = document.createElement('input')
host.after(outside)
opener.focus()
opener.setSelectionRange(3, 5)

export const nodes = { opener, host, outside }
export const events: string[] = []

type Settings = Omit<
  FocusScopeProps,
  'children' | 'onMountAutoFocus' | 'onUnmountAutoFocus'
>
export interface Options extends Settings {
  content?:
    | 'auto'
    | 'text'
    | 'links'
    | 'disabled'
    | 'redirect'
    | 'shadow'
    | 'radio'
    | 'scroll'
  nested?: 'trapped' | 'untrapped'
  hiddenSibling?: boolean
  controller?: Settings
  iframe?: boolean
  guards?: boolean
}

function controls(content: Options['content']) {
  let redirected = false
  const first = <input id="first" />
  const last = <input id="last" />
  switch (content) {
    case 'auto':
      return <input autoFocus id="first" />
    case 'text':
      return <p id="message">Loading</p>
    case 'links':
      return (
        <a href="#start" id="first">
          Start
        </a>
      )
    case 'disabled':
      return (
        <>
          <div inert>
            <input />
          </div>
          {first}
          {last}
          <fieldset disabled>
            <input />
          </fieldset>
        </>
      )
    case 'redirect':
      return (
        <>
          <button
            type="button"
            onFocus={() => {
              if (!redirected) {
                redirected = true
                document.getElementById('last')?.focus()
              }
            }}
          >
            Redirect
          </button>
          {first}
          {last}
        </>
      )
    case 'radio':
      return (
        <>
          {first}
          <input type="radio" name="color" defaultChecked id="last" />
          <input type="radio" name="color" />
        </>
      )
    case 'shadow':
      return (
        <>
          {first}
          <div
            ref={(node) => {
              if (node && !node.shadowRoot) {
                const input = document.createElement('input')
                input.id = 'last'
                node.attachShadow({ mode: 'open' }).append(input)
              }
            }}
          />
        </>
      )
    case 'scroll':
      return (
        <div style={{ height: 70, overflow: 'auto' }}>
          {first}
          <div style={{ height: 450 }} />
          {last}
        </div>
      )
    default:
      return (
        <>
          {first}
          {last}
        </>
      )
  }
}

export function render(options: Options = {}) {
  const { content, nested, controller, hiddenSibling, iframe, guards, ...props } = options
  let tree = (
    <FocusScope
      focusOnIdle={false}
      onMountAutoFocus={() => events.push('open')}
      onUnmountAutoFocus={() => events.push('close')}
      {...props}
    >
      <div id="content">
        {controls(content)}
        {nested && (
          <FocusScope trapped={nested === 'trapped'} focusOnIdle={false}>
            <input id="inner" />
          </FocusScope>
        )}
      </div>
    </FocusScope>
  )
  if (controller)
    tree = <FocusScopeController {...controller}>{tree}</FocusScopeController>
  if (hiddenSibling)
    tree = (
      <>
        {tree}
        <div style={{ display: 'none' }}>
          <FocusScope trapped focusOnIdle={false}>
            <input />
          </FocusScope>
        </div>
      </>
    )
  if (guards)
    tree = (
      <FocusGuards>
        <input />
      </FocusGuards>
    )
  if (iframe) {
    const frame = document.createElement('iframe')
    document.body.append(frame)
    const owner = frame.contentDocument!
    const other = owner.createElement('input')
    other.id = 'outside'
    owner.body.append(other)
    tree = createPortal(tree, owner.body)
  }

  flushSync(() => root.render(tree))
}

export function close() {
  flushSync(() => root.render(null))
}
