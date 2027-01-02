'use client'

import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react'
import type {
  EnrichedTextInputInstance,
  EnrichedTextInput,
} from 'react-native-enriched-html'
import type { Format, RichHostProps } from '@thestralui/contracts/input/rich-text'
import { parseDocument } from './document'
import { loadInput } from './load'

const methods = {
  bold: 'toggleBold',
  italic: 'toggleItalic',
  underline: 'toggleUnderline',
  strike: 'toggleStrikeThrough',
  code: 'toggleInlineCode',
  h1: 'toggleH1',
  h2: 'toggleH2',
  h3: 'toggleH3',
  h4: 'toggleH4',
  h5: 'toggleH5',
  h6: 'toggleH6',
  orderedList: 'toggleOrderedList',
  unorderedList: 'toggleUnorderedList',
  blockquote: 'toggleBlockQuote',
} as const satisfies Record<Format, keyof EnrichedTextInputInstance>

function wrap(value: string) {
  return `<html>${value}</html>`
}

export function RichHost(props: RichHostProps) {
  const [Input, setInput] = useState<typeof EnrichedTextInput>()
  const [failure, setFailure] = useState<Error>()
  useEffect(() => {
    let mounted = true
    loadInput().then(
      (input) => {
        if (!mounted) return
        if (input) setInput(() => input)
        else
          setFailure(
            new Error('Install react-native-enriched-html@1.3.1 to use RichTextEditor.')
          )
      },
      (error) => {
        if (mounted) setFailure(error)
      }
    )
    return () => {
      mounted = false
    }
  }, [])
  if (failure) throw failure
  // The web engine reconstructs its document when the placeholder changes.
  // Start the replacement from the latest accepted editor value.
  const prompt = props.direction === 'rtl' ? '' : (props.placeholder ?? '')
  const key = (props.disabled || props.readOnly ? 'locked:' : 'edit:') + prompt
  return Input ? <Editor key={key} {...props} Input={Input} prompt={prompt} /> : null
}

function Editor({
  Input,
  prompt,
  ...props
}: RichHostProps & { Input: typeof EnrichedTextInput; prompt: string }) {
  const { value, controlRef, disabled, readOnly, frame: Frame } = props
  const input = useRef<EnrichedTextInputInstance>(null)
  const [initial] = useState(() => wrap(value))
  const displayed = useRef(value)
  const interacted = useRef(false)
  const applying = useRef(false)
  const [, redraw] = useReducer((n) => n + 1, 0)
  const editable = !disabled && !readOnly
  const minHeight = Math.max(112, props.lineHeight * 4 + 20)

  useImperativeHandle(
    controlRef,
    () => ({
      focus: () => {
        if (!disabled) input.current?.focus()
      },
      blur: () => input.current?.blur(),
      toggle(format) {
        if (!editable) return
        interacted.current = true
        input.current?.[methods[format]]()
      },
      setLink({ start, end, text }, href) {
        if (!editable) return
        interacted.current = true
        input.current?.setLink(start, end, text || href, href)
      },
      removeLink({ start, end }) {
        if (editable) input.current?.removeLink(start, end)
      },
    }),
    [disabled, editable]
  )

  // Keep defaultValue stable. Changing it reconstructs the web editor and
  // loses focus. Reconcile after every proposal, even if the owner declined it.
  useLayoutEffect(() => {
    if (displayed.current === value) return
    displayed.current = value
    applying.current = true
    try {
      input.current?.setValue(wrap(value))
    } finally {
      applying.current = false
    }
  })

  return (
    <Frame
      editable={editable}
      editor={props}
      parse={parseDocument}
      onShortcut={({ nativeEvent }) => props.onShortcut(nativeEvent.command)}
      style={{ minHeight }}
    >
      <Input
        ref={input}
        defaultValue={initial}
        editable={editable}
        placeholder={prompt}
        testID={props.testID}
        nativeID={props.id}
        accessibilityLabel={props.label}
        accessibilityHint={
          !prompt && props.placeholder && !value
            ? [props.placeholder, props.hint].filter(Boolean).join('. ')
            : props.hint
        }
        accessibilityState={{ disabled }}
        placeholderTextColor={props.muted}
        cursorColor={props.accent}
        allowFontScaling
        useHtmlNormalizer={false}
        linkRegex={null}
        mentionIndicators={[]}
        style={{
          minHeight,
          padding: 10,
          color: props.color,
          backgroundColor: props.background,
          fontSize: props.fontSize,
          fontFamily: props.fontFamily,
          lineHeight: props.lineHeight,
        }}
        htmlStyle={{
          a: { color: props.accent, textDecorationLine: 'underline' },
          code: { color: props.color, backgroundColor: props.background },
          blockquote: { borderColor: props.accent, color: props.color },
          ul: { bulletColor: props.color },
          ol: { markerColor: props.color },
        }}
        onFocus={() => {
          interacted.current = true
          props.onFocus()
        }}
        onBlur={props.onBlur}
        onChangeSelection={({ nativeEvent: { start, end, text } }) =>
          props.onSelection({ start, end, text })
        }
        onChangeState={({ nativeEvent: s }) =>
          props.onState({
            bold: s.bold,
            italic: s.italic,
            underline: s.underline,
            strike: s.strikeThrough,
            code: s.inlineCode,
            h1: s.h1,
            h2: s.h2,
            h3: s.h3,
            h4: s.h4,
            h5: s.h5,
            h6: s.h6,
            orderedList: s.orderedList,
            unorderedList: s.unorderedList,
            blockquote: s.blockQuote,
            link: s.link,
          })
        }
        onChangeHtml={({ nativeEvent }) => {
          if (!interacted.current || applying.current || !editable) return
          const next = parseDocument(nativeEvent.value).html
          // Native setValue can echo after the command returns. The engine
          // wraps inline fragments in a paragraph when serializing them.
          if (next === displayed.current || next === `<p>${displayed.current}</p>`) return
          displayed.current = next
          props.onChange(next)
          redraw()
        }}
      />
    </Frame>
  )
}
