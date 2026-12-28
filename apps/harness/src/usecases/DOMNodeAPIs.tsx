import { useLayoutEffect, useRef, useState } from 'react'
import { Input, ScrollView, Text, View, YStack } from 'thestralui'

type Observations = Record<string, boolean | string | number>

function inspect(
  parent: HTMLElement,
  first: HTMLElement,
  second: HTMLElement,
  label: HTMLElement,
  input: HTMLElement
) {
  const rect = parent.getBoundingClientRect()
  const results: Observations = {
    'parent-contains-childA': parent.contains(first),
    'parent-contains-childB': parent.contains(second),
    'childA-contains-parent': first.contains(parent),
    hasChildNodes: parent.hasChildNodes(),
    'children-length': parent.children.length,
    'childNodes-length': parent.childNodes.length,
    childElementCount: parent.childElementCount,
    isConnected: parent.isConnected,
    'getElementById-works': !!parent.ownerDocument.getElementById('dom-node-childA'),
    'compareDocumentPosition-contained': !!(parent.compareDocumentPosition(first) & 16),
    'parent-nodeType': parent.nodeType,
    'parent-nodeName-exists': !!parent.nodeName,
    'text-textContent': label.textContent ?? '',
    'getRootNode-exists': !!parent.getRootNode(),
    'parentNode-exists': !!first.parentNode,
    'parentElement-exists': !!first.parentElement,
  }
  for (const key of [
    'firstChild',
    'lastChild',
    'firstElementChild',
    'lastElementChild',
    'offsetParent',
    'ownerDocument',
  ] as const)
    results[`${key}-exists`] = !!parent[key]
  for (const key of ['nextSibling', 'nextElementSibling'] as const)
    results[`childA-${key}-exists`] = !!first[key]
  for (const key of ['previousSibling', 'previousElementSibling'] as const)
    results[`childB-${key}-exists`] = !!second[key]
  for (const key of ['width', 'height'] as const)
    results[`rect-has-${key}`] = rect[key] > 0
  for (const key of ['x', 'y', 'left', 'right', 'top', 'bottom'] as const)
    results[`rect-has-${key}`] = typeof rect[key] === 'number'
  for (const key of [
    'offsetWidth',
    'offsetHeight',
    'clientWidth',
    'clientHeight',
  ] as const)
    results[`${key}-positive`] = parent[key] > 0
  try {
    input.focus()
    results['focus-works'] = input.ownerDocument.activeElement === input
    input.blur()
    results['blur-works'] = input.ownerDocument.activeElement !== input
  } catch {
    results['focus-works'] = results['blur-works'] = false
  }
  return results
}

export function DOMNodeAPIs() {
  const nodes = useRef<
    Partial<
      Record<'parent' | 'first' | 'second' | 'label' | 'input' | 'scroll', HTMLElement>
    >
  >({})
  const attach = (name: keyof typeof nodes.current) => (node: unknown) => {
    nodes.current[name] = node as HTMLElement
  }
  const [results, setResults] = useState<Observations>({})
  useLayoutEffect(() => {
    const { parent, first, second, label, input, scroll } = nodes.current
    setResults(
      parent && first && second && label && input && scroll
        ? inspect(parent, first, second, label, input)
        : { error: 'refs not attached' }
    )
  }, [])
  return (
    <YStack gap="2" padding="2">
      <View id="dom-node-parent" ref={attach('parent')} gap="2">
        <View
          id="dom-node-childA"
          ref={attach('first')}
          width={100}
          height={50}
          bg="blue-200"
        />
        <View
          id="dom-node-childB"
          ref={attach('second')}
          width={100}
          height={50}
          bg="red-200"
        />
        <Text id="dom-node-text" ref={attach('label')}>
          hello dom
        </Text>
        <ScrollView id="dom-node-scroll" ref={attach('scroll')} height={60}>
          <View height={200} />
        </ScrollView>
        <Input id="dom-node-input" ref={attach('input')} aria-label="Focus sample" />
      </View>
      <YStack id="dom-node-results">
        {Object.entries(results).map(([key, value]) => (
          <Text key={key} data-testid={`result-${key}`}>
            {key}={String(value)}
          </Text>
        ))}
      </YStack>
    </YStack>
  )
}
