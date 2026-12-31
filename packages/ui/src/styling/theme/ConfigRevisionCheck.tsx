import { htmlTemplates } from '../html/htmlHosts'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import React from 'react'
import { getConfigRevisionSnapshot, type ConfigRevisionParts } from '../grammarConfig'
import type { ThestralUIInternalConfig } from '../types/types'

const partNames = [
  'media',
  'themeNames',
  'themeVariables',
  'tokens',
  'fonts',
  'shorthands',
] as const

const useRevisionMarker =
  process.env.NODE_ENV === 'production' ? () => null : useDevelopmentRevision

function useDevelopmentRevision(config: ThestralUIInternalConfig) {
  const ref = React.useRef<React.ComponentRef<'span'>>(null)
  const checked = React.useRef(false)
  const client = getConfigRevisionSnapshot(config)
  const clientParts = JSON.stringify(client.parts)

  useIsomorphicLayoutEffect(() => {
    if (checked.current) return
    checked.current = true

    const marker = ref.current
    const serverRevision = marker?.getAttribute('data-thestralui-config-revision')
    const serverPartsJSON = marker?.getAttribute('data-thestralui-config-revision-parts')
    if (!serverRevision || !serverPartsJSON || serverRevision === client.revision) return

    let serverParts: Partial<ConfigRevisionParts> = {}
    try {
      serverParts = JSON.parse(serverPartsJSON)
    } catch {
      // Malformed server metadata still permits the revision check below.
    }

    const differingParts = partNames.filter(
      (part) => serverParts[part] !== client.parts[part]
    )
    console.error(
      `[thestralui] Server/client config revision mismatch during hydration: server "${serverRevision}", client "${client.revision}". Differing parts: ${differingParts.join(', ') || 'unknown'}. Every input to the config revision must have identical names and queries in both environments; values may be omitted from an optimized client config, but their theme, variable, token, font, media, and shorthand names must remain.`
    )
  }, [client.revision, clientParts])

  return { ref, client, clientParts }
}

export function ConfigRevisionCheck({
  config,
}: {
  config: ThestralUIInternalConfig
}): React.JSX.Element | null {
  const marker = useRevisionMarker(config)
  if (!marker) return null
  const { ref, client, clientParts } = marker

  return React.cloneElement(htmlTemplates.span, {
    ref,
    'aria-hidden': true,
    hidden: true,
    'data-thestralui-config-revision': client.revision,
    'data-thestralui-config-revision-parts': clientParts,
  })
}
