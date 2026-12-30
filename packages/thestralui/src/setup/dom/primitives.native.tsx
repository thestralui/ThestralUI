import { unitlessNumberProperties } from '@thestralui/core/style/grammar/runtime'
import { nativeHost as Native } from '@thestralui/native/rendering/primitives.native'
import { createHTMLHosts } from '@thestralui/native/rendering/html'
import { createFrames } from '@thestralui/ui/styling/html/frames'

const hosts = createHTMLHosts(Native, () => globalThis.DOMRect || undefined)
const renderDOMView = hosts.renderDOMView
const renderDOMText = hosts.renderDOMText
const renderDOMImage = hosts.renderDOMImage
const renderDOMTextInput = hosts.renderDOMTextInput
export const createDOMRefCallback = hosts.createDOMRefCallback
export const {
  DOMViewportProvider,
  useViewportScale_DO_NOT_USE,
  DOMView,
  DOMText,
  DOMImage,
  DOMTextInput,
  DOMRuntimeView,
  DOMRuntimeText,
  DOMRuntimeImage,
  DOMRuntimeTextInput,
} = createFrames(
  {
    renderDOMView,
    renderDOMText,
    renderDOMImage,
    renderDOMTextInput,
    createDOMRefCallback,
  },
  function useHostDimensions() {
    return Native.useWindowDimensions()
  },
  unitlessNumberProperties
)
