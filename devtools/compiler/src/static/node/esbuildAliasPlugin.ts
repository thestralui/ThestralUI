import type { Plugin } from 'esbuild'

/**
 * alias plugin
 * @description
 * config example:
 * ```
 * {
 *   '@lib': '/some/absolute/path'
 * }
 * ```
 * then `import { something } from 'thestralui/styling'` will be transformed to
 * `import { something } from '/some/absolute/path/xxx'`
 * @param {object} config
 */
export const esbuildAliasPlugin = (config: Record<string, string>): Plugin => {
  const alias = config && Object.keys(config)
  return {
    name: 'path-alias',

    setup(build) {
      if (!alias || !alias.length) {
        return
      }
      const main = (k: string) => {
        const targetPath = config[k].replace(/\/$/, '')
        return {
          path: targetPath,
        }
      }

      alias.forEach((k) => {
        build.onResolve({ filter: new RegExp(`^.*${k}$`) }, () => {
          return main(k)
        })
        build.onResolve({ filter: new RegExp(`^.*\\/${k}\\/.*$`) }, () => {
          return main(k)
        })
      })
    },
  }
}
