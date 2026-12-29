import type { JSX } from 'react'
import type { StyleObject } from '@thestralui/core/style/to-css/types'

export let getStyleTags: (styles: StyleObject[]) => JSX.Element | undefined

export function bindWrapStyleTags(host: { getStyleTags: typeof getStyleTags }) {
  ;({ getStyleTags } = host)
}
