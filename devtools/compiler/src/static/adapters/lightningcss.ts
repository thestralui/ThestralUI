import { createRequire } from 'node:module'

const nodeRequire = createRequire(
  typeof __filename === 'string' ? __filename : import.meta.url
)

/**
 * Group matching steps from independent token scales in the transfer stream.
 * Ordering category names from the end keeps width and inline-size families
 * together. Each original property still has its own name and value.
 */
function tokenOrder(name: string) {
  const token = /^--c-([^-]+)-(.+)$/.exec(name)
  return token ? token[2] + '\0' + [...token[1]!].reverse().join('') : name
}

export function compactZeroCSS(css: string) {
  const { transform } = nodeRequire('lightningcss') as typeof import('lightningcss')
  return transform({
    filename: 'thestralui-zero.css',
    code: Buffer.from(css),
    minify: true,
    visitor: {
      Rule: {
        style(rule) {
          const { declarations, importantDeclarations } = rule.value.declarations
          if (
            !declarations.length ||
            importantDeclarations.length ||
            rule.value.rules.length
          )
            return

          const ordered: { declaration: (typeof declarations)[number]; key: string }[] =
            []
          const names = new Set<string>()
          for (const declaration of declarations) {
            if (declaration.property !== 'custom') return
            const { name, value } = declaration.value
            // Reorder only independent, literal design-token or font declarations.
            if (
              !/^--[cf]-/.test(name) ||
              names.has(name) ||
              !value.every(
                (part) =>
                  part.type === 'length' || part.type === 'color' || part.type === 'token'
              )
            )
              return
            names.add(name)
            ordered.push({ declaration, key: tokenOrder(name) })
          }

          ordered.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
          rule.value.declarations.declarations = ordered.map(
            ({ declaration }) => declaration
          )
          return rule
        },
      },
    },
  }).code.toString()
}
