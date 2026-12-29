// The package entry binds these frames to the current host renderers.
type Frames = ReturnType<typeof import('./frames').createFrames>

export const DOMImage: Frames['DOMImage']
export const DOMText: Frames['DOMText']
export const DOMTextInput: Frames['DOMTextInput']
export const DOMView: Frames['DOMView']
