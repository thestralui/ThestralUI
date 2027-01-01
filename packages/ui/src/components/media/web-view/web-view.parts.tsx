'use client'

import { View } from '../../../styling/types/native-view'
import { getStyleTags } from '../../../runtime/ports/wrapStyleTags'
import { type ThestralUIElement } from '../../../styling/types/types'
import { useCallback, useEffect, useRef, useState } from 'react'
import { WebViewFrame, type DocumentAction } from './web-view-frame'
import { type WebViewNavigationState, type WebViewProps } from './web-view-types'

type Entry = { document: string; url: string }
type Status = WebViewNavigationState['status']

type Page = NonNullable<React.ComponentRef<'span'>['ownerDocument']['defaultView']>
type FrameLocation = { src: string } | { srcDoc: string }
type FrameSource = FrameLocation & { release?: () => void }

type DocumentHost = {
  isWebAddress: (value: string) => boolean

  resolveDocumentLink: (href: string, base: string) => InstanceType<Page['URL']>

  documentRequest: () => InstanceType<Page['AbortController']>

  isDocumentHost: (node: unknown) => node is React.ComponentRef<'span'>

  documentFrameSource: (
    url: string,
    response: Awaited<ReturnType<Page['fetch']>>,
    signal: AbortSignal
  ) => Promise<FrameSource>

  documentHTMLSource: (
    html: string,
    signal: AbortSignal
  ) => FrameSource | Promise<FrameSource>

  needsDocumentRequest: (
    container: Pick<React.ComponentRef<'div'>, 'ownerDocument'>,
    url: string
  ) => boolean

  hasDocumentError: (doc: React.ComponentRef<'iframe'>['contentDocument']) => boolean

  followDocumentLinks: (
    element: React.ComponentRef<'iframe'>,
    doc: NonNullable<React.ComponentRef<'iframe'>['contentDocument']>,
    visit: (href: string) => void
  ) => () => void
  frameAttributes: {
    readonly className: 't-document-view'
    readonly sandbox: 'allow-same-origin'
    readonly referrerPolicy: 'no-referrer'
  }

  frameStyle: string

  observeFrameFocus: (frame: React.ComponentRef<'iframe'>) => () => void

  scrollToAnchor: (
    doc: NonNullable<React.ComponentRef<'iframe'>['contentDocument']>,
    url: string
  ) => void
}

function withoutHash(url: string) {
  return url.split('#', 1)[0]
}

function Reader({
  host,
  source,
  loadDocument,
  ...props
}: WebViewProps & { host: DocumentHost }) {
  const {
    isWebAddress,
    resolveDocumentLink,
    documentRequest,
    isDocumentHost,
    documentFrameSource,
    documentHTMLSource,
    needsDocumentRequest,
    hasDocumentError,
    followDocumentLinks,
    frameAttributes,
    frameStyle,
    observeFrameFocus,
    scrollToAnchor,
  }: DocumentHost = host
  const transport = useRef(loadDocument)
  const hasTransport = Boolean(loadDocument)
  useEffect(() => {
    transport.current = loadDocument
  }, [loadDocument])
  const initialURL = source.uri ?? 'about:blank'
  const [history, setHistory] = useState({
    entries: [{ document: withoutHash(initialURL), url: initialURL }],
    index: 0,
  })
  const [status, setStatus] = useState<Status>(
    source.html != null || isWebAddress(initialURL) ? 'loading' : 'error'
  )
  const [attempt, setAttempt] = useState(0)
  const [content, setContent] = useState<{
    key: string
    location: FrameLocation
    release?: () => void
  }>()
  const mount = useRef<ThestralUIElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const attachFrame = useCallback(
    (element: HTMLIFrameElement | null) => {
      frame.current = element
      if (!element) return
      // Iframe errors do not bubble to React's delegated event listener.
      element.onerror = () => {
        content?.release?.()
        setStatus('error')
      }
      const stopObserving = observeFrameFocus(element)
      return () => {
        stopObserving()
        element.onerror = null
        frame.current = null
      }
    },
    [observeFrameFocus, content?.release]
  )
  const removeListener = useRef<() => void>(() => {})
  const entry = history.entries[history.index]
  const inline = entry.document === 'about:blank' && source.html != null
  const valid = inline || isWebAddress(entry.url)
  const frameKey = JSON.stringify([entry.document, attempt, hasTransport])
  const state = {
    status,
    url: entry.url,
    canGoBack: history.index > 0,
    canGoForward: history.index + 1 < history.entries.length,
  }

  function changeEntry(next: Entry) {
    if (entry.document !== next.document) {
      removeListener.current()
      setStatus('loading')
    } else {
      const doc = frame.current?.contentDocument
      if (doc) scrollToAnchor(doc, next.url)
    }
  }

  function navigate(action: DocumentAction) {
    if (action === 'retry') {
      if (valid) {
        removeListener.current()
        setStatus('loading')
        setAttempt((count) => count + 1)
      }
      return
    }
    const index = history.index + (action === 'back' ? -1 : 1)
    const next = history.entries[index]
    if (next) {
      changeEntry(next)
      setHistory({ entries: history.entries, index })
    }
  }

  function loaded(element: HTMLIFrameElement) {
    if (frame.current !== element) return
    content?.release?.()
    removeListener.current()
    const doc = element.contentDocument
    if (hasDocumentError(doc)) {
      setStatus('error')
      return
    }
    setStatus('ready')
    if (!doc) return
    scrollToAnchor(doc, entry.url)
    function visit(href: string) {
      let url: URL
      try {
        url = resolveDocumentLink(
          href,
          href.startsWith('#') ? entry.document : doc!.baseURI
        )
      } catch {
        return
      }
      if (!isWebAddress(url.href) && !(inline && withoutHash(url.href) === 'about:blank'))
        return
      const next = { document: withoutHash(url.href), url: url.href }
      changeEntry(next)
      setHistory((current) => {
        if (current.entries[current.index].url === next.url) return current
        return {
          entries: [...current.entries.slice(0, current.index + 1), next],
          index: current.index + 1,
        }
      })
    }
    removeListener.current = followDocumentLinks(element, doc, visit)
  }

  useEffect(() => {
    const container = mount.current
    if (!isDocumentHost(container) || !valid) return
    const request = documentRequest()
    const requestDocument = transport.current
    const location = inline
      ? documentHTMLSource(source.html!, request.signal)
      : requestDocument && needsDocumentRequest(container, entry.document)
        ? Promise.resolve()
            .then(() => requestDocument(entry.document, request.signal))
            .then((response) =>
              documentFrameSource(entry.document, response, request.signal)
            )
        : { src: entry.document }
    function show({ release, ...location }: FrameSource) {
      if (!request.signal.aborted) setContent({ key: frameKey, location, release })
    }
    if ('then' in location) {
      location.then(show, () => {
        if (!request.signal.aborted) setStatus('error')
      })
    } else {
      show(location)
    }
    return () => {
      request.abort()
      removeListener.current()
    }
  }, [
    entry.document,
    source.html,
    inline,
    valid,
    frameKey,
    needsDocumentRequest,
    isDocumentHost,
    documentRequest,
    documentFrameSource,
    documentHTMLSource,
  ])

  return (
    <WebViewFrame {...props} state={state} navigate={navigate}>
      {getStyleTags([['', '', 'document-view', undefined, [frameStyle]]])}
      <View ref={mount} flex={1} minHeight={0}>
        {valid && content?.key === frameKey && (
          <iframe
            key={frameKey}
            ref={attachFrame}
            className={frameAttributes.className}
            title={props.title}
            sandbox={frameAttributes.sandbox}
            referrerPolicy={frameAttributes.referrerPolicy}
            tabIndex={status === 'ready' ? 0 : -1}
            onLoad={(event) => loaded(event.currentTarget)}
            {...content.location}
          />
        )}
      </View>
    </WebViewFrame>
  )
}

export function createWebView(host: DocumentHost) {
  return function WebView(props: WebViewProps) {
    return (
      <Reader
        host={host}
        key={
          props.source.html == null
            ? `uri:${props.source.uri}`
            : `html:${props.source.html}`
        }
        {...props}
      />
    )
  }
}
