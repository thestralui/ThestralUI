// The package entry binds these frames to the current host renderers.
type Frames = ReturnType<typeof import('./frames').createFrames>

export let DOMImage: Frames['DOMImage']

export let DOMText: Frames['DOMText']

export let DOMTextInput: Frames['DOMTextInput']

export let DOMView: Frames['DOMView']

export function bindStylingHtmlPrimitives(host: {
  DOMImage: typeof DOMImage
  DOMText: typeof DOMText
  DOMTextInput: typeof DOMTextInput
  DOMView: typeof DOMView
}) {
  ;({ DOMImage, DOMText, DOMTextInput, DOMView } = host)
}
