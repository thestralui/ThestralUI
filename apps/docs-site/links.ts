import { parse, type DefaultTreeAdapterTypes } from 'parse5'

type Node = DefaultTreeAdapterTypes.Node

type Link = { from: string; value: string }

export function checkLinks(
  pages: Map<string, string>,
  assets: Set<string>,
  exampleLinks: Link[] = []
) {
  const origin = 'https://docs.invalid'
  const anchors = new Map<string, Set<string>>()
  const links = [...exampleLinks]
  for (const [path, html] of pages) {
    const ids = new Set<string>()
    function visit(node: Node) {
      if ('attrs' in node) {
        for (const { name, value } of node.attrs) {
          if (name === 'id' || (name === 'name' && node.tagName === 'a')) ids.add(value)
          if (name === 'href' || name === 'src' || name === 'poster')
            links.push({ from: path, value })
        }
      }
      if ('childNodes' in node) node.childNodes.forEach(visit)
    }
    visit(parse(html))
    anchors.set(path, ids)
  }
  const broken = new Set<string>()
  for (const { from, value } of links) {
    const url = new URL(value, origin + from)
    if (url.origin !== origin) continue
    const path = decodeURIComponent(url.pathname).replace(/\/index\.html$/, '/')
    const target = anchors.get(path) ?? anchors.get(path + '/')
    const fragment = decodeURIComponent(url.hash.slice(1))
    if (target ? fragment && !target.has(fragment) : !assets.has(path))
      broken.add(from + ' → ' + value)
  }
  if (broken.size) throw Error('Broken internal links:\n' + [...broken].sort().join('\n'))
}
