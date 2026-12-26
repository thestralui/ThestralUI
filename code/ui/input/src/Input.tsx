import { createStyledHOC, type GetProps, View, styled } from '@thestralui/core'
import { useWebRef } from '@thestralui/element'
import React from 'react'
import { styledBody } from './shared'
import type { InputExtraProps } from './types'

// Keep platform-specific settings off the DOM host.
const nativeProps = new Set([
  'native',
  'label',
  'keyboardAppearance',
  'returnKeyType',
  'submitBehavior',
  'blurOnSubmit',
  'caretHidden',
  'contextMenuHidden',
  'selectTextOnFocus',
  'secureTextEntry',
  'maxFontSizeMultiplier',
  'allowFontScaling',
  'multiline',
  'keyboardType',
  'autoFocusNative',
  'textContentType',
  'onEndEditing',
  'onContentSizeChange',
  'clearButtonMode',
  'clearTextOnFocus',
  'enablesReturnKeyAutomatically',
  'dataDetectorTypes',
  'scrollEnabled',
  'passwordRules',
  'rejectResponderTermination',
  'lineBreakStrategyIOS',
  'lineBreakModeIOS',
  'smartInsertDelete',
  'inputAccessoryViewID',
  'inputAccessoryViewButtonLabel',
  'disableKeyboardShortcuts',
  'underlineColorAndroid',
  'importantForAutofill',
  'disableFullscreenUI',
  'inlineImageLeft',
  'inlineImagePadding',
  'returnKeyLabel',
  'textBreakStrategy',
  'textAlignVertical',
  'verticalAlign',
  'showSoftInputOnFocus',
  'numberOfLines',
])

// The component name is styling metadata, never a default submitted form key.
const { name: displayName, ...webInputDefaults } = styledBody[0]
// A browser sizes a textarea from rows, including the final CSS padding
// and border. A line-height calculation here misses the skin's insets.
const StyledInput = styled(View, { displayName, ...webInputDefaults }, styledBody[1])

/**
 * A web-aligned input component.
 * @see — Docs https://github.com/roopism/thestralUI
 */
export const Input = createStyledHOC(
  StyledInput,
  (
    props: Omit<GetProps<typeof StyledInput>, keyof InputExtraProps> & InputExtraProps,
    _forwardedRef
  ) => {
    const { onChangeText, onSubmitEditing, onSelectionChange, selection, ...hostProps } =
      props
    const { autoCorrect } = hostProps
    const multiline = props.multiline ?? (props.rows ?? props.numberOfLines ?? 1) > 1
    // A textarea ignores type and would expose both password and hidden values.
    const type = props.type?.toLowerCase()
    if (type === 'hidden' || type === 'password' || props.secureTextEntry) {
      hostProps.render = styledBody[0].render
      hostProps.type = type === 'hidden' ? 'hidden' : 'password'
      delete hostProps.rows
    } else if (multiline && hostProps.render == null) {
      hostProps.render = 'textarea'
      hostProps.rows ??= props.numberOfLines
    }

    for (const key in hostProps) {
      if (nativeProps.has(key)) delete hostProps[key as keyof typeof hostProps]
    }

    const { ref, composedRef } = useWebRef<HTMLInputElement | HTMLTextAreaElement>(
      _forwardedRef
    )
    // convert native-style values to web equivalents
    if (typeof autoCorrect === 'boolean')
      hostProps.autoCorrect = autoCorrect ? 'on' : 'off'

    // Handle selection changes
    React.useEffect(() => {
      const node = ref.current
      if (!node || !onSelectionChange) return

      // Browsers dispatch both events for a range, but only selectionchange
      // when the caret moves with an arrow key.
      let previousStart: number | undefined
      let previousEnd: number | undefined
      const handleSelectionChange = () => {
        const start = node.selectionStart
        const end = node.selectionEnd
        if (start == null || end == null) return
        if (previousStart === start && previousEnd === end) return
        previousStart = start
        previousEnd = end
        onSelectionChange({ nativeEvent: { selection: { start, end } } })
      }

      node.addEventListener('selectionchange', handleSelectionChange)
      node.addEventListener('select', handleSelectionChange)
      return () => {
        node.removeEventListener('selectionchange', handleSelectionChange)
        node.removeEventListener('select', handleSelectionChange)
      }
    }, [onSelectionChange, ref, hostProps.render])

    // Sync selection prop
    const start = selection?.start
    const end = selection?.end ?? start
    React.useEffect(() => {
      const node = ref.current
      // Fields without a text selection API expose null and reject setSelectionRange.
      if (node?.selectionStart != null && start !== undefined && end !== undefined) {
        node.setSelectionRange(start, end)
      }
    }, [ref, start, end, hostProps.render, hostProps.type, hostProps.value])

    if (onSubmitEditing) {
      hostProps.onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        props.onKeyDown?.(e)
        const composing = e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229
        if (e.key === 'Enter' && !composing && !e.defaultPrevented) {
          // A submit action may transfer focus, so consume the original key.
          if (
            e.currentTarget.tagName === 'TEXTAREA' &&
            props.submitBehavior === 'newline'
          )
            return
          e.preventDefault()
          onSubmitEditing({ nativeEvent: { text: (e.target as HTMLInputElement).value } })
        }
      }
    }
    if (onChangeText) {
      hostProps.onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onChangeText(e.target.value)
        props.onChange?.(e)
      }
    }

    return (
      <StyledInput
        ref={composedRef as typeof _forwardedRef}
        {...(hostProps as GetProps<typeof StyledInput>)}
      />
    )
  }
)

export type InputProps = GetProps<typeof Input>
