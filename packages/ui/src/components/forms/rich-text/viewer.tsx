'use client'

import { useMemo, type ReactNode } from 'react'
import type { RichNode, RichParser } from '@thestralui/contracts/input/rich-text'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb } from '../../../runtime/environment'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Anchor } from '../../navigation/anchor/anchor.parts'
import type { RichTextViewerProps } from './rich-text.types'

const blocks = new Set([
  'p',
  'ol',
  'ul',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
])

export function createRichTextViewer(parse: RichParser) {
  return function RichTextViewer(props: RichTextViewerProps) {
    const { value, label, testID } = props
    const nodes = useMemo(() => parse(value).nodes, [value])
    const system = useLook(props.native)
    const direction = useDirection(props.direction)
    const body = useControlTypography(props.typographyRole ?? 'body')
    const heading = useControlTypography('title')
    const numbers = numberFormat({}, props.locale ?? pageLanguage?.())

    function inline(node: RichNode, index: number): ReactNode {
      if (typeof node === 'string') return node
      const { tag, children, href } = node
      if (tag === 'br') return '\n'
      const content = children.map(inline)
      if (tag === 'a')
        return (
          <Anchor key={index} href={href} textDecorationLine="underline" color="accent">
            {content}
          </Anchor>
        )
      if (blocks.has(tag))
        return (
          <Text key={index}>
            {content}
            {'\n'}
          </Text>
        )
      return (
        <Text
          key={index}
          render={isWeb ? tag : undefined}
          {...(tag === 'b' && { fontWeight: '700' as const })}
          {...(tag === 'i' && { fontStyle: 'italic' as const })}
          {...(tag === 'u' && { textDecorationLine: 'underline' as const })}
          {...(tag === 's' && { textDecorationLine: 'line-through' as const })}
          {...(tag === 'code' && {
            fontFamily: 'monospace',
            backgroundColor: 'color/10',
          })}
        >
          {content}
        </Text>
      )
    }

    function paragraphs(children: RichNode[]): ReactNode {
      const result: ReactNode[] = []
      let run: RichNode[] = []
      function flush() {
        if (run.some((n) => typeof n !== 'string' || n.trim())) {
          result.push(
            <Text key={result.length} userSelect="text" {...body.text} color="color">
              {run.map(inline)}
            </Text>
          )
        }
        run = []
      }
      for (const child of children) {
        if (typeof child === 'string' || !blocks.has(child.tag)) {
          run.push(child)
          continue
        }
        flush()
        const { tag, children: content } = child
        const key = result.length
        if (tag === 'ol' || tag === 'ul') {
          const items = content.filter(
            (item) => typeof item !== 'string' && item.tag === 'li'
          )
          result.push(
            <View key={key} role="list" gap={6}>
              {items.map(
                (item, i) =>
                  typeof item !== 'string' && (
                    <View key={i} role="listitem" flexDirection="row" gap={8}>
                      <Text {...body.text} color="color">
                        {tag === 'ol' ? numbers.format(i + 1) + '.' : '•'}
                      </Text>
                      <View flex={1} gap={6}>
                        {paragraphs(item.children)}
                      </View>
                    </View>
                  )
              )}
            </View>
          )
        } else if (tag === 'blockquote') {
          result.push(
            <View
              key={key}
              render={isWeb ? 'blockquote' : undefined}
              borderInlineStartWidth={3}
              borderColor="accent"
              margin={0}
              paddingInlineStart={12}
              gap={6}
            >
              {paragraphs(content)}
            </View>
          )
        } else {
          const level = tag.startsWith('h') ? Number(tag.slice(1)) : 0
          result.push(
            <Text
              key={key}
              userSelect="text"
              color="color"
              margin={0}
              {...(level ? heading.text : body.text)}
              {...(level
                ? {
                    role: 'heading' as const,
                    'aria-level': level,
                    fontSize: Math.max(
                      body.token.size,
                      heading.token.size + 6 - 2 * level
                    ),
                  }
                : {})}
              render={isWeb && tag !== 'li' ? tag : undefined}
            >
              {content.map(inline)}
            </Text>
          )
        }
      }
      flush()
      return result
    }

    return (
      <View
        testID={testID}
        direction={direction}
        style={props.style}
        gap={system ? 10 : 8}
        role="group"
        aria-label={label}
        accessible={false}
      >
        {paragraphs(nodes)}
      </View>
    )
  }
}
