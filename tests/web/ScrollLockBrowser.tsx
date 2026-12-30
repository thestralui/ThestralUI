import { createThestralUI } from 'thestralui/styling'
import { RemoveScroll } from 'thestralui/unstyled'
import { createPortal, flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

createThestralUI({})

const root = createRoot(document.body.appendChild(document.createElement('main')))

export function lock(enabled = true, iframe = false) {
  const panel = (
    <RemoveScroll enabled={enabled}>
      <div
        id="panel"
        style={{
          position: 'fixed',
          top: 100,
          left: 200,
          overflow: 'auto',
          height: 100,
          width: 180,
        }}
      >
        <div style={{ height: 700 }}>Overlay content</div>
      </div>
    </RemoveScroll>
  )
  flushSync(() =>
    root.render(
      iframe
        ? createPortal(panel, document.querySelector('iframe')!.contentDocument!.body)
        : panel
    )
  )
}

export function setup() {
  document.body.style.margin = '8px'
  document.body.style.padding = '12px'
  document.body.insertAdjacentHTML(
    'afterbegin',
    `
    <header style="background:#17335c;color:white;position:sticky;top:0;height:40px">Sticky header</header>
    <div id="background" style="position:fixed;top:100px;left:10px;height:100px;width:180px;overflow:auto"><div style="height:700px">Background content</div></div>
    <div style="height:2400px"></div><input id="editor" value="Bottom of the page">
  `
  )
}
