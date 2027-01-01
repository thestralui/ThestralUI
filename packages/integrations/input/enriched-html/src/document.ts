import { parseFragment, type DefaultTreeAdapterMap } from 'parse5'
import type {
  RichDocument,
  RichNode,
  RichTag,
} from '@thestralui/contracts/input/rich-text'

const allowed = new Set<string>([
  'p',
  'br',
  'b',
  'i',
  'u',
  's',
  'code',
  'a',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ol',
  'ul',
  'li',
  'blockquote',
] satisfies RichTag[])

const discard = new Set([
  'script',
  'style',
  'iframe',
  'template',
  'object',
  'embed',
  'noscript',
  'textarea',
  'title',
  'select',
  'audio',
  'video',
  'canvas',
  'svg',
  'math',
])
const aliases = new Map([
  ['strong', 'b'],
  ['em', 'i'],
  ['strike', 's'],
  ['del', 's'],
])

export function safeLink(value: string) {
  const href = value.trim()
  // Validate after HTML entity decoding. Reject embedded control characters
  // and backslashes so the OS and the browser agree about the protocol.
  if (
    !/^(?:https?:\/\/[^/?#]+|mailto:.+|tel:.+)/i.test(href) ||
    /[\s\u0000-\u001f\u007f-\u009f<>"\\]/u.test(href)
  )
    return
  return href
}

function escapeText(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

// An inert parser decodes entities and handles malformed HTML identically on
// all three targets. Rebuild from the allowlist without serializing input nodes.
export function parseDocument(input: string): RichDocument {
  if (!input) return { html: '', nodes: [] }
  const output: string[] = []
  let hasText = false
  function read(children: DefaultTreeAdapterMap['childNode'][], depth: number) {
    const result: RichNode[] = []
    for (const node of children) {
      if ('value' in node) {
        const text = node.value
        if (depth === 0 && !text.trim() && /[\r\n]/.test(text)) continue
        hasText ||= !!text.trim()
        result.push(text)
        output.push(escapeText(text))
        continue
      }
      if (
        !('tagName' in node) ||
        node.namespaceURI !== 'http://www.w3.org/1999/xhtml' ||
        discard.has(node.tagName) ||
        depth >= 64
      )
        continue
      const name = aliases.get(node.tagName) ?? node.tagName
      const href =
        name === 'a'
          ? safeLink(node.attrs.find((a) => a.name === 'href')?.value ?? '')
          : undefined
      if (!allowed.has(name) || (name === 'a' && !href)) {
        for (const child of read(node.childNodes, depth + 1)) result.push(child)
        continue
      }
      const tag = name as RichTag
      output.push(href ? `<a href="${escapeText(href)}">` : `<${tag}>`)
      result.push({ tag, href, children: read(node.childNodes, depth + 1) })
      if (tag !== 'br') output.push(`</${tag}>`)
    }
    return result
  }
  const nodes = read(parseFragment(input).childNodes, 0)
  // Both empty paragraphs and the engine's single break mean an empty Field.
  return hasText ? { html: output.join(''), nodes } : { html: '', nodes: [] }
}
