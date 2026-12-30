import ts from 'typescript-api'
import { propGroups, type PropGroup } from '../../docs/prop-groups'
import type { Binding, DeclaredProps } from './api-public-contracts-family-api'

function origins(props: DeclaredProps, key: string) {
  const nodes = new Set<ts.Declaration>()
  for (const member of props.members.get(key) ?? []) {
    if (!member.declarations?.length) return new Set<ts.Declaration>()
    for (const node of member.declarations) nodes.add(node)
  }
  return nodes
}

export function inheritedProps(bindings: Map<string, Binding>) {
  const hosts = new Map<PropGroup, DeclaredProps>()
  for (const host of ['view', 'text'] as const) {
    const props = bindings.get(
      host === 'view' ? 'thestralui:View' : 'thestralui:Text'
    )?.props
    if (props) hosts.set(host, props)
  }
  const groups = new Map<PropGroup, Set<string>>()
  for (const key of Object.keys(propGroups) as PropGroup[]) groups.set(key, new Set())
  const membership = new Map<DeclaredProps, Map<string, PropGroup>>()

  // Mapped types (Omit, Pick, styled variants) can have synthetic symbols.
  // Match the original declarations, optionality AND instantiated value type.
  function groupOf(
    props: DeclaredProps,
    key: string,
    value: string
  ): PropGroup | undefined {
    const nodes = [...origins(props, key)]
    if (!nodes.length) return
    for (const [host, base] of hosts) {
      if (base.get(key) !== value) continue
      const source = origins(base, key)
      if (nodes.length === source.size && nodes.every((node) => source.has(node)))
        return host
    }
    // An intersection can preserve both source declarations, e.g. Input
    // combines CSS and native text styles. Every contributor must be a host.
    if (
      nodes.length > 1 &&
      nodes.every((node) =>
        [...hosts.values()].some((host) => origins(host, key).has(node))
      )
    )
      return 'style'
    // Native ScrollView/Image and React DOM attributes extend the two
    // styled hosts. Never include a component's local override of these.
    const paths = nodes.map((node) => node.getSourceFile().fileName)
    if (
      paths.every(
        (p) =>
          p.includes('/node_modules/@thestralui/ui/types/styling/types/native/') ||
          p.includes(
            '/node_modules/react-native/types_generated/Libraries/Components/View/'
          )
      )
    )
      return 'native'
    if (
      paths.every((p) => p.includes('/node_modules/@types/react/')) &&
      nodes.every(
        ({ parent }) =>
          ts.isInterfaceDeclaration(parent) &&
          /(?:HTML|DOM|Aria)Attributes$/.test(parent.name.text)
      )
    )
      return 'html'
    if (paths.every((p) => p.includes('/node_modules/csstype/'))) return 'style'
    if (
      paths.every((p) =>
        p.endsWith('/@thestralui/ui/types/components/forms/input/input-native-props.d.ts')
      )
    )
      return 'editor'
  }

  function index(props: DeclaredProps) {
    if (membership.has(props)) return
    const found = new Map<string, PropGroup>()
    membership.set(props, found)
    for (const [key, value] of props) {
      const name = key.replace(/^\?/, '')
      let group = groupOf(props, key, value)
      if (!group) continue
      if (/^(?:accessib|aria-|role$|importantForAccessibility)/.test(name))
        group = 'accessibility'
      else if (/^on[A-Z]/.test(name)) group = 'events'
      else if (/\bFlatStyle(?:Value|Object)\b/.test(value)) group = 'style'
      found.set(key, group)
      groups.get(group)!.add(name)
    }
  }
  for (const binding of bindings.values()) {
    index(binding.props)
    for (const part of binding.parts.values()) index(part)
  }
  const lines = ['# Inherited props', '']
  for (const [key, names] of groups) {
    if (!names.size) continue
    lines.push(`<h2 id="${key}">${propGroups[key]}</h2>`, '')
    for (const name of [...names].sort()) lines.push('- `' + name + '`')
    lines.push('')
  }
  return { membership, markdown: lines.join('\n') }
}
