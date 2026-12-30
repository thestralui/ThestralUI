// Render a replacement into the host bundler. There is no client-side package
// dependency and a discarded import leaves no module behind.
export function excludedModuleSource(format: 'cjs' | 'esm') {
  const assignment = format === 'cjs' ? 'module.exports =' : 'export default'
  return `function excluded() {
    const target = function () {
      if (typeof process !== 'undefined' && process.env.NODE_ENV === 'development' && process.env.DEBUG?.startsWith('thestralui')) {
        console.warn('This export was excluded by excludeReactNativeWebExports.', new Error().stack)
      }
      return excluded()
    }
    target.prototype.isReactComponent = true
    return new Proxy(target, {
      get(object, key) {
        return Reflect.has(object, key) ? Reflect.get(object, key) : excluded()
      }
    })
  }
  ${assignment} excluded()`
}
