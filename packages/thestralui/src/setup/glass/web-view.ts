import { createWebView } from '@thestralui/ui/components/media/web-view/web-view.parts'
import * as links from '@thestralui/web/rendering/document/links'
import * as frame from '@thestralui/web/rendering/document/iframe'
import * as response from '@thestralui/web/rendering/document/response'

export const WebView = /* @__PURE__ */ createWebView({ ...links, ...frame, ...response })
