import { readFileSync } from 'node:fs'
import { globSync } from 'glob'
import type { Violation } from '../../repo/ci/lib/exceptions'
import { nativeMetricFiles } from './native-layout-metrics'
import type { Gate } from './run'

const metric =
  /^(?:width|height|side|size|gap|pad|constant|equalToConstant|lessThanOrEqualToConstant|greaterThanOrEqualToConstant|top|bottom|leading|trailing|left|right|dx|dy|(?:.*(?:Inset|Padding|Spacing|Margin|Radius|Width|Height|Size|Gap)|inset|padding|spacing|margin|radius)(?:s|Top|Bottom|Left|Right|Leading|Trailing|Horizontal|Vertical|Start|End)?)$/
const layoutCall =
  /^(?:NSDirectionalEdgeInsets|UIEdgeInsets(?:Make)?|NSEdgeInsetsMake|CGSize(?:Make)?|CGRectMake|LayoutParams|setPadding(?:Relative|Left|Right|Top|Bottom|Start|End)?|setSize|setSpacing|setCornerRadius|setMargins|setContentInsets|setContentInset|cornerRadius|padding|margins|spacing|insetBy|equalToConstant|constraintEqualToConstant)$/
const numeric = /^(?:\d+(?:\.\d+)?|\.\d+)[fFL]?$/
const lexemes =
  /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"""[\s\S]*?"""|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\d+(?:\.\d+)?[fFL]?|\.\d+[fF]?|[A-Za-z_$][\w$]*|\?\?|\?:|[+\-*/=!<>]=|&&|\|\||[^\s]/g

// A library cannot create another metrics file by moving a constant to a different
// class or header. Resolve exported literal constants at their use site.
export function nativeLiteralConstants(source: string) {
  const declarations =
    /(?:\bstatic\s+let|\bconst\s+val|\b(?:static\s+)?const\s+(?:CGFloat|double|float|int)|#define)\s+(\w+)(?:\s*:\s*\w+)?\s*(?:=\s*)?[+-]?(?:\d+(?:\.\d+)?|\.\d+)[fF]?\s*(?=[;,}\n]|$)/g
  const code = source.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"/g, ' ')
  return [...code.matchAll(declarations)].map((match) => match[1])
}

export function nativeLayoutViolations(
  path: string,
  source: string,
  external = new Set<string>()
) {
  const tokens = [...source.matchAll(lexemes)]
    .filter(([word]) => !word.startsWith('//') && !word.startsWith('/*'))
    .map((match) => ({ word: match[0], at: match.index }))
  const word = (i: number) => tokens[i]?.word ?? ''
  const bindings = new Map<string, number>()
  const results = new Map<number, Violation>()
  function lineBreak(i: number) {
    return (
      i > 0 &&
      source.slice(tokens[i - 1].at + word(i - 1).length, tokens[i].at).includes('\n')
    )
  }
  function report(i: number) {
    const offset = tokens[i].at
    const line = source.slice(0, offset).split('\n').length
    results.set(offset, {
      path,
      line,
      rule: 'native-layout-literal',
      snippet: source
        .slice(
          source.lastIndexOf('\n', offset) + 1,
          source.indexOf('\n', offset) < 0 ? undefined : source.indexOf('\n', offset)
        )
        .trim(),
    })
  }
  // Walk expressions, including multiline calls and defaults. Multipliers and
  // divisors express proportions; numeric operands of density/dp carry a dimension.
  function inspect(start: number, call: boolean) {
    let depth = 0
    let argument = 0
    for (let i = start; i < tokens.length; i++) {
      const value = word(i),
        previous = word(i - 1),
        next = word(i + 1)
      if (
        !call &&
        i > start &&
        !depth &&
        lineBreak(i) &&
        !['??', '?:', '+', '-', '?', ':'].includes(value)
      )
        break
      if (value === ';' || value === '{' || value === '}' || value === '&&') break
      if (value === ')' || value === ']') {
        if (!depth) break
        depth--
      } else if (value === '(' || value === '[') depth++
      else if (value === ',' && !depth) {
        if (!call) break
        argument++
        if (word(start - 2) === 'LayoutParams' && argument === 2) break
      }
      if (
        next === '(' ||
        previous === '$' ||
        (previous === '.' &&
          (numeric.test(value) || (!bindings.has(value) && !external.has(value))))
      )
        continue
      if (previous === '(' && word(i - 2) === 'ratio') continue
      const index = numeric.test(value) || external.has(value) ? i : bindings.get(value)
      if (index === undefined) continue
      if (['>', '<', '>=', '<=', '==', '!='].includes(previous)) continue
      if (
        (['*', '/'].includes(previous) && !numeric.test(word(i - 2))) ||
        (['*', '/'].includes(next) && !numeric.test(word(i + 2)))
      )
        continue
      // A zero clamp or conditional sentinel is dimensionless. Directly authored
      // zero padding/insets must still use the native zero or central metrics.
      if (
        Number.parseFloat(word(index)) === 0 &&
        ((depth > 0 &&
          previous === '(' &&
          ['max', 'maxOf', 'min', 'minOf'].includes(word(i - 2))) ||
          (['?', ':'].includes(previous) && i !== start))
      )
        continue
      report(index)
    }
  }
  // Collect declarations first. A member or local constant may follow its use.
  const aliases = new Map<string, string>()
  for (let i = 0; i < tokens.length; i++) {
    if (word(i) !== '=') continue
    const name = word(i - 2) === ':' ? word(i - 3) : word(i - 1)
    let rhs = i + 1
    if (word(rhs) === '-' || word(rhs) === '+') rhs++
    const value = word(rhs)
    if (!/^[A-Za-z_]\w*$/.test(name) || !value) continue
    const end =
      rhs + 1 === tokens.length ||
      lineBreak(rhs + 1) ||
      [';', ',', '}'].includes(word(rhs + 1))
    if (!end) continue
    if (numeric.test(value)) bindings.set(name, rhs)
    else if (/^[A-Za-z_]\w*$/.test(value)) aliases.set(name, value)
  }
  for (const [name, target] of aliases) {
    let next: string | undefined = target
    const seen = new Set<string>()
    while (next && !seen.has(next)) {
      seen.add(next)
      const literal = bindings.get(next)
      if (literal !== undefined) {
        bindings.set(name, literal)
        break
      }
      next = aliases.get(next)
    }
  }
  for (let i = 0; i < tokens.length; i++) {
    const value = word(i),
      next = word(i + 1)
    if (
      numeric.test(value) &&
      ((next === '*' && /^(?:dp|density)$/.test(word(i + 2))) ||
        (next === '.' && word(i + 2) === 'dp'))
    )
      report(i)
    if (layoutCall.test(value) && (next === '(' || next === ':')) inspect(i + 2, true)
    if (!metric.test(value) || value === 'stepSize') continue
    if (
      next === '??' ||
      next === '?:' ||
      next === '+=' ||
      next === '-=' ||
      next === '='
    ) {
      inspect(i + 2, false)
    } else if (next === ':') {
      // Distinguish a Swift/Kotlin type annotation from an argument or ObjC selector.
      const typed = /^[A-Z]\w*$/.test(word(i + 2)) && word(i + 3) === '='
      if (typed || ['(', '.'].includes(word(i + 3)) || !/^[A-Z]\w*$/.test(word(i + 2)))
        inspect(i + (typed ? 4 : 2), false)
    }
  }
  return [...results.values()]
}

export default {
  name: 'native-layout-literals',
  description: 'Use token values or registered platform metrics in native layout.',
  async run() {
    const paths = globSync('packages/**/*.{swift,kt,m,mm,h}', {
      ignore: [
        '**/{node_modules,dist,build,Pods,tests,__tests__,fixtures,androidTest}/**',
      ],
    }).sort()
    if (
      !paths.includes(
        'packages/integrations/system-ui/expo-modules/ios/glass/GlassButtonLayout.swift'
      ) ||
      !paths.some((path) => path.endsWith('.kt'))
    )
      throw Error('Native library sources missing')
    const violations: Violation[] = []
    for (const [path, expected] of nativeMetricFiles) {
      if (!paths.includes(path) || readFileSync(path, 'utf8') !== expected)
        violations.push({
          path,
          line: 1,
          rule: 'native-layout-bridge',
          snippet: 'Regenerate native metrics from their shared definition.',
        })
    }
    const sources = paths
      .filter((path) => !nativeMetricFiles.has(path))
      .map((path) => ({ path, source: readFileSync(path, 'utf8') }))
    const named = new Set(sources.flatMap(({ source }) => nativeLiteralConstants(source)))
    for (const { path, source } of sources)
      violations.push(...nativeLayoutViolations(path, source, named))
    return {
      violations,
      notes: [
        'Scanned ' +
          paths.length +
          ' native library sources; verified ' +
          nativeMetricFiles.size +
          ' generated metric bridges.',
      ],
    }
  },
} satisfies Gate
