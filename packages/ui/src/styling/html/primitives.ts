// Tag descriptors are constructed when the module loads. Resolve their host
// when React renders them, after setup has supplied the native frames.
import { createElement } from 'react'

type Frames = ReturnType<typeof import('./frames').createFrames>
type Primitives = Pick<Frames, 'DOMImage' | 'DOMText' | 'DOMTextInput' | 'DOMView'>
let frames: Primitives

export function bindStylingHtmlPrimitives(host: Primitives) {
  frames = host
}

export function DOMImage(props: Parameters<Frames['DOMImage']>[0]) {
  return createElement(frames.DOMImage, props)
}

export function DOMText(props: Parameters<Frames['DOMText']>[0]) {
  return createElement(frames.DOMText, props)
}

export function DOMTextInput(props: Parameters<Frames['DOMTextInput']>[0]) {
  return createElement(frames.DOMTextInput, props)
}

export function DOMView(props: Parameters<Frames['DOMView']>[0]) {
  return createElement(frames.DOMView, props)
}
