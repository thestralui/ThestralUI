'use client'

import { View, getStyleTags, type ThestralUIElement } from '@thestralui/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { WebViewFrame, type DocumentAction } from './WebViewFrame'
import {
  lacksNavigationStatus,
  documentFrameSource,
  observeDocumentLinks,
} from './webViewResponse'
import {
  isWebAddress,
  type WebViewNavigationState,
  type WebViewProps,
} from './webViewTypes'

import { frameStyle, observeFrameFocus, scrollToAnchor } from './iframe'

type Entry = { document: string; url: string }
type Status = WebViewNavigationState['status']

function withoutHash(url: string) {
  return url.split('#', 1)[0]
}

function Reader({ source, loadDocument, ...props }: WebViewProps) {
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
    location: Awaited<ReturnType<typeof documentFrameSource>>
  }>()
  const mount = useRef<ThestralUIElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const attachFrame = useCallback((element: HTMLIFrameElement | null) => {
    frame.current = element
    if (!element) return
    // Iframe errors do not bubble to React's delegated event listener.
    element.onerror = () => setStatus('error')
    const stopObserving = observeFrameFocus(element)
    return () => {
      stopObserving()
      element.onerror = null
      frame.current = null
    }
  }, [])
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
    removeListener.current()
    const doc = element.contentDocument
    // Browsers isolate foreign documents and withhold their network status.
    // A readable frame can report HTTP errors and expose individual link visits.
    const timing = doc?.defaultView?.performance?.getEntriesByType?.('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined
    if (timing && timing.responseStatus >= 400) {
      setStatus('error')
      return
    }
    setStatus('ready')
    if (!doc) return
    scrollToAnchor(doc, entry.url)
    function visit(href: string) {
      let url: URL
      try {
        url = new URL(href, href.startsWith('#') ? entry.document : doc!.baseURI)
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
    if (lacksNavigationStatus(element.ownerDocument)) {
      removeListener.current = observeDocumentLinks(doc, visit)
      return
    }
    function follow(event: MouseEvent) {
      const anchor = (event.target as Element | null)?.closest?.('a[href]')
      if (
        !anchor ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return
      event.preventDefault()
      visit(anchor.getAttribute('href')!)
    }
    doc.addEventListener('click', follow)
    removeListener.current = () => doc.removeEventListener('click', follow)
  }

  useEffect(() => {
    const container = mount.current
    if (!(container instanceof HTMLElement) || !valid) return
    const request = new AbortController()
    const requestDocument = transport.current
    if (
      requestDocument &&
      !inline &&
      new URL(entry.document).origin === container.ownerDocument.location.origin &&
      lacksNavigationStatus(container.ownerDocument)
    ) {
      Promise.resolve()
        .then(() => requestDocument(entry.document, request.signal))
        .then((response) => documentFrameSource(entry.document, response))
        .then(
          (location) => {
            if (!request.signal.aborted) setContent({ key: frameKey, location })
          },
          () => {
            if (!request.signal.aborted) setStatus('error')
          }
        )
    } else {
      setContent({
        key: frameKey,
        location: inline ? { srcDoc: source.html! } : { src: entry.document },
      })
    }
    return () => {
      request.abort()
      removeListener.current()
    }
  }, [entry.document, source.html, inline, valid, frameKey])

  return (
    <WebViewFrame {...props} state={state} navigate={navigate}>
      {getStyleTags([['', '', 'document-view', undefined, [frameStyle]]])}
      <View ref={mount} flex={1} minHeight={0}>
        {valid && content?.key === frameKey && (
          <iframe
            key={frameKey}
            ref={attachFrame}
            className="t-document-view"
            title={props.title}
            sandbox="allow-same-origin"
            referrerPolicy="no-referrer"
            tabIndex={status === 'ready' ? 0 : -1}
            onLoad={(event) => loaded(event.currentTarget)}
            {...content.location}
          />
        )}
      </View>
    </WebViewFrame>
  )
}

export function WebView(props: WebViewProps) {
  return (
    <Reader
      key={
        props.source.html == null
          ? `uri:${props.source.uri}`
          : `html:${props.source.html}`
      }
      {...props}
    />
  )
}
