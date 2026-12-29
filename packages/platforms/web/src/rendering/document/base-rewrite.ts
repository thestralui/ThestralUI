export async function resolveDocumentBase(
  html: string,
  address: string
): Promise<string> {
  const { defaultTreeAdapter, parse } = await import('parse5')
  // Locate the effective base without loading any response resources in the host.
  // Editing only this attribute preserves raw text, document mode and link targets.
  const doc = parse(html, { scriptingEnabled: false, sourceCodeLocationInfo: true })
  const root = doc.childNodes
    .filter(defaultTreeAdapter.isElementNode)
    .find((el) => el.tagName === 'html')!
  const head = root.childNodes
    .filter(defaultTreeAdapter.isElementNode)
    .find((el) => el.tagName === 'head')!
  const base = head.childNodes
    .filter(defaultTreeAdapter.isElementNode)
    .find((el) => el.tagName === 'base' && el.attrs.some((attr) => attr.name === 'href'))
  const href = new URL(
    base?.attrs.find((attr) => attr.name === 'href')?.value || address,
    address
  ).href
  const attribute =
    'href="' +
    href.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;') +
    '"'
  const location = base?.sourceCodeLocation?.attrs?.href
  if (location) {
    return (
      html.slice(0, location.startOffset) + attribute + html.slice(location.endOffset)
    )
  }
  const doctype = doc.childNodes.find(defaultTreeAdapter.isDocumentTypeNode)
  const start =
    head.sourceCodeLocation?.startTag?.endOffset ??
    root.sourceCodeLocation?.startTag?.endOffset ??
    doctype?.sourceCodeLocation?.endOffset ??
    0
  return html.slice(0, start) + '<base ' + attribute + '>' + html.slice(start)
}
