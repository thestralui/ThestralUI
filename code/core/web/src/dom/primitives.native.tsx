import { unitlessNumberProperties } from '@thestralui/style-grammar/runtime'
import * as Native from 'react-native'
import { createHTMLHosts } from './nativeHosts'
import { createFrames } from './frames'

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
