import { unitlessNumberProperties } from '@thestralui/style-grammar/runtime'
import * as Native from 'react-native'
import { createHTMLHosts } from './nativeHosts'
import { createFrames } from './frames'

const hosts = createHTMLHosts(Native, () => globalThis.DOMRect || undefined)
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
} = createFrames(hosts, Native.useWindowDimensions, unitlessNumberProperties)
