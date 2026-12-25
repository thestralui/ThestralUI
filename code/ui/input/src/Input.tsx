import { createStyledHOC, type GetProps, View, styled } from '@thestralui/core'
import { useWebRef } from '@thestralui/element'
import React from 'react'
import { resolveMultilineInputSize, styledBody } from './shared'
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
  'onScroll',
  'onKeyPress',
  'clearButtonMode',
  'clearTextOnFocus',
  'enablesReturnKeyAutomatically',
  'dataDetectorTypes',
  'scrollEnabled',
  'passwordRules',
  'rejectResponderTermination',
  'spellCheck',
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

const StyledInput = styled(View, styledBody[0], styledBody[1]).resolve(
  resolveMultilineInputSize
)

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
    const { autoCapitalize, autoCorrect } = hostProps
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
    if (autoCapitalize === 'sentences' || autoCapitalize === 'words')
      hostProps.autoCapitalize = 'on'
    else if (autoCapitalize === 'none' || autoCapitalize === 'characters')
      hostProps.autoCapitalize = 'off'

    // Handle selection changes
    React.useEffect(() => {
      const node = ref.current
      if (!node || !onSelectionChange) return

      const handleSelectionChange = () => {
        onSelectionChange({
          nativeEvent: {
            selection: {
              start: node.selectionStart ?? 0,
              end: node.selectionEnd ?? 0,
            },
          },
        })
      }

      node.addEventListener('select', handleSelectionChange)
      return () => node.removeEventListener('select', handleSelectionChange)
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
    }, [ref, start, end, hostProps.render, hostProps.type])

    if (onSubmitEditing) {
      hostProps.onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        props.onKeyDown?.(e)
        const composing = e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229
        if (e.key === 'Enter' && !composing && !e.defaultPrevented) {
          // A submit action may transfer focus, so consume the original key.
          if (e.currentTarget.tagName === 'INPUT') e.preventDefault()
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
