export function parseNativeTransform(raw: string): any[] | null {
  const out: any[] = []
  const pattern = /([A-Za-z][\w]*)\(([^()]*)\)/g
  let end = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(raw))) {
    if (raw.slice(end, match.index).trim().replace(/^,/, '').trim()) return null
    end = pattern.lastIndex
    const name = match[1]
    const values = match[2].split(/\s*,\s*|\s+/).filter(Boolean)
    if (!values.length) return null
    const converted: (string | number)[] = []
    for (const value of values) {
      converted.push(
        /^-?(?:\d+\.?\d*|\.\d+)(?:px|dp)$/i.test(value)
          ? Number.parseFloat(value)
          : /^-?(?:\d+\.?\d*|\.\d+)$/.test(value)
            ? Number(value)
            : value
      )
    }
    if (name === 'translate' || name === 'translate3d') {
      if (name === 'translate3d' ? converted.length !== 3 : converted.length > 2)
        return null
      const [x, y, z] = converted
      if (z != null && z !== 0) {
        if (!converted.every(Number.isFinite)) return null
        // Fabric accepts two-axis translate arrays only. Keep the depth in
        // the translation column of a 4x4 transform instead.
        out.push({ matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1] })
      } else {
        out.push({ translateX: x })
        if (y != null) out.push({ translateY: y })
      }
    } else if (name === 'skew') {
      if (converted.length > 2) return null
      const [x, y] = converted
      if (y == null || y === 0) {
        out.push({ skewX: x === 0 ? '0deg' : x })
      } else {
        // CSS skew(a,b) shears both original axes simultaneously.
        const shear = (angle: string | number) => {
          if (angle === 0) return 0
          if (typeof angle !== 'string' || !/(deg|rad)$/.test(angle)) return NaN
          const n = Number.parseFloat(angle)
          return Math.tan(angle.endsWith('deg') ? (n * Math.PI) / 180 : n)
        }
        const horizontal = shear(x)
        const vertical = shear(y)
        if (!Number.isFinite(horizontal) || !Number.isFinite(vertical)) return null
        out.push({ matrix: [1, vertical, 0, horizontal, 1, 0, 0, 0, 1] })
      }
    } else if (name === 'matrix' || name === 'matrix3d') {
      if (!converted.every(Number.isFinite)) return null
      if (name === 'matrix3d' && converted.length === 16) out.push({ matrix: converted })
      else if (name === 'matrix' && converted.length === 6) {
        const [a, b, c, d, x, y] = converted
        out.push({ matrix: [a, b, 0, c, d, 0, x, y, 1] })
      } else return null
    } else if (
      name === 'scale' &&
      converted.length > 1 &&
      converted[0] !== converted[1]
    ) {
      out.push({ scaleX: converted[0] }, { scaleY: converted[1] })
    } else {
      out.push({ [name]: converted[0] })
    }
  }
  // React Native rejects matrices alongside other transform objects. Let
  // its CSS transform parser handle chains that require matrix composition.
  if (out.length > 1 && out.some((item) => 'matrix' in item)) return null
  return end && !raw.slice(end).trim() ? out : null
}
