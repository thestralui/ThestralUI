type Line = { text: string; x: number; y: number; width: number; height: number }

export function measureTitle(lines: readonly Line[], androidSpaceWidth: number) {
  let left = Infinity
  let right = -Infinity
  let height = 0
  let rendered = ''
  for (const [index, line] of lines.entries()) {
    // RN's Android FontMetricsUtil pairs getLineLeft with getLineWidth.
    // The latter counts the separator at a soft wrap. These titles use
    // single spaces. Keep checking the rest of the line, including its x.
    const wrap = index < lines.length - 1 && line.text.endsWith(' ')
    left = Math.min(left, line.x)
    right = Math.max(right, line.x + line.width - (wrap ? androidSpaceWidth : 0))
    height = Math.max(height, line.y + line.height)
    rendered += line.text
  }
  return { left, right, height, rendered: rendered.replace(/\s/g, '') }
}
