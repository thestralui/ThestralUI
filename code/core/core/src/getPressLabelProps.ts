import { Fragment, isValidElement, type ReactNode } from 'react'

type ContentProps = {
  children?: ReactNode
  'aria-hidden'?: boolean | 'true' | 'false'
  'aria-label'?: string
  accessibilityLabel?: string
}

const enum Content {
  Glyph,
  Opaque,
  Named,
}

function contentName(node: ReactNode): Content {
  if (Array.isArray(node)) {
    return node.reduce((kind, child) => Math.max(kind, contentName(child)), Content.Glyph)
  }
  if (isValidElement<ContentProps>(node)) {
    const { type, props } = node
    if (String(props['aria-hidden']) === 'true') return Content.Glyph
    if (props['aria-label'] || props.accessibilityLabel) return Content.Named
    if (
      type !== Fragment &&
      typeof type !== 'string' &&
      !(type as { staticConfig?: unknown }).staticConfig
    ) {
      return Content.Opaque
    }
    return contentName(props.children)
  }
  return typeof node === 'number' ||
    typeof node === 'bigint' ||
    (typeof node === 'string' && /[\p{L}\p{N}]/u.test(node))
    ? Content.Named
    : Content.Glyph
}

/** Supplies a localized fallback while allowing a rendered caption to name its control. */
export function getPressLabelProps(
  children: ReactNode,
  fallback: string
): { 'aria-label'?: string; title?: string; accessibilityHint?: string } {
  const kind = contentName(children)
  if (kind === Content.Glyph) return { 'aria-label': fallback }
  if (kind === Content.Opaque) {
    return process.env.THESTRALUI_TARGET === 'native'
      ? { 'aria-label': fallback }
      : { title: fallback }
  }
  return {}
}
