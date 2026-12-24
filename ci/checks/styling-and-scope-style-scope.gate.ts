import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss, { type ChildNode } from 'postcss'
import selectorParser, { type Selector } from 'postcss-selector-parser'
import type { Violation } from '../../scripts/lib/exceptions'
import type { Gate } from './run'
import { styleFiles } from './styling-and-scope-style-files'

type Scope = 0 | 1 | 2 // outside, on the component root, inside the component

function scopeOf(selector: Selector, parent: Scope = 0): Scope {
  let scope: Scope = 0
  for (const node of selector.nodes) {
    if (node.type === 'nesting') scope = parent
    if (
      (node.type === 'class' && /^(?:is_|t_|tm-|thestralui-)/.test(node.value)) ||
      (node.type === 'attribute' && /^data-(?:thestralui|tm)-/.test(node.attribute)) ||
      (node.type === 'pseudo' && node.value === ':scope')
    )
      scope = Math.max(scope, 1) as Scope
    if (
      node.type === 'pseudo' &&
      /^:(?:where|is)$/.test(node.value) &&
      node.nodes?.length
    ) {
      const weakest = Math.min(...node.nodes.map((s) => scopeOf(s, parent)))
      scope = Math.max(scope, weakest) as Scope
    }
    if (node.type === 'combinator') {
      if (scope && (node.value === ' ' || node.value === '>')) scope = 2
      else if (scope === 1) scope = 0
    }
  }
  return scope
}

export function scanScope(root: string) {
  const files = styleFiles(root, true)
  const violations: Violation[] = []
  for (const path of files) {
    const scopes = new Map<ChildNode, Scope>()
    postcss
      .parse(readFileSync(join(root, path), 'utf8'), { from: path })
      .walkRules((rule) => {
        let parentScope: Scope = 0
        let keyframe = false
        for (
          let parent = rule.parent;
          parent && parent.type !== 'root';
          parent = parent.parent
        ) {
          if (parent.type === 'atrule' && /(?:^|-)keyframes$/i.test(parent.name))
            keyframe = true
          if (parent.type === 'rule') {
            parentScope = scopes.get(parent) ?? 0
            break
          }
        }
        if (keyframe) return
        const branches = selectorParser().astSync(rule.selector).nodes
        const branchScopes = branches.map((branch) => {
          // CSS nesting without an explicit '&' implicitly selects descendants.
          let hasNesting = false
          branch.walkNesting(() => {
            hasNesting = true
          })
          const nested = parentScope && !hasNesting
          const scope = nested
            ? scopeOf(
                selectorParser().astSync('& ' + branch.toString()).first!,
                parentScope
              )
            : scopeOf(branch, parentScope)
          if (!scope)
            violations.push({
              path,
              line: rule.source?.start?.line,
              rule: 'style-scope',
              snippet: branch.toString().trim(),
              message:
                'Selector may match outside a ThestralUI component: ' +
                branch.toString().trim(),
            })
          return scope
        })
        scopes.set(rule, Math.min(...branchScopes) as Scope)
      })
  }
  return {
    violations,
    notes: [`Checked selector branches in ${files.length} authored stylesheets.`],
  }
}

export default {
  name: 'styling-and-scope-style-scope',
  description: 'Contain each authored CSS selector branch within a ThestralUI component.',
  async run() {
    return scanScope(process.cwd())
  },
} satisfies Gate
