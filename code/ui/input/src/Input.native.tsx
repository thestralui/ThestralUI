import { useNativeControlLabel } from '@thestralui/web/internal-runtime'
import { guardDrawnControl, isAndroid } from '@thestralui/core'
import React from 'react'
import { nativeControlView } from '@thestralui/native'
import {
  TextInput,
  useColorScheme,
  useWindowDimensions,
  StyleSheet,
  type TextInputProps as RNTextInputProps,
} from 'react-native'
import type { TextInputInstance } from '@thestralui/react-native-types'
import {
  useConfiguration,
  getNativeCapabilities,
  resolveControl,
  shouldRenderNativePlatform,
  createStyledHOC,
  type GetProps,
  styled,
} from '@thestralui/core'
import { useFieldControl, useFieldInputLabel } from '@thestralui/field'
import { registerFocusable } from '@thestralui/focusable'
import { useNativeInputRef } from '@thestralui/element'
import { resolveMultilineInputSize, styledBody } from './shared'
import type { InputExtraProps as SharedInputExtraProps } from './types'

type ClipboardHandler = `on${'Copy' | 'Cut' | 'Paste'}${'' | 'Capture'}`

export type InputExtraProps = Omit<
  SharedInputExtraProps,
  ClipboardHandler | 'inlist' | 'onChange' | 'onInput' | 'onKeyDown'
> & {
  children?: React.ReactNode
  onChange?: (event: { target: { value: string }; type: 'change' }) => void
  onInput?: (event: { target: { value: string }; type: 'input' }) => void
  onKeyDown?: (event: {
    key: string
    type: 'keydown'
    readonly defaultPrevented: boolean
    preventDefault(): void
  }) => void
}

const Field = nativeControlView('Input')

type EditorDraft = {
  key: string
  text?: string
  focused?: boolean
  selection?: { start: number; end: number }
  host?: 'drawn' | 'plain' | 'system' | 'hidden'
}

const NativeTextInput: React.ComponentType<
  RNTextInputProps & React.RefAttributes<TextInputInstance>
> = TextInput

const StyledInput = styled(
  NativeTextInput,
  { ...styledBody[0], outlineWidth: 0 },
  styledBody[1]
).resolve(resolveMultilineInputSize)

/**
 * A web-aligned input component for React Native.
 * @see — Docs https://github.com/roopism/thestralUI
 */
export type InputProps = GetProps<typeof Input>

export const Input = createStyledHOC(
  StyledInput,
  (
    props: Omit<GetProps<typeof StyledInput>, keyof InputExtraProps> & InputExtraProps,
    forwardedRef
  ) => {
    const {
      // Web props we need to convert
      type: inputType,
      native,
      label,
      disabled: ownDisabled,
      readOnly: readOnlyProp,
      editable,
      id,
      rows,
      autoComplete,
      autoFocus,
      enterKeyHint,

      // Callbacks
      onChange,
      onInput,
      onKeyDown,
      onChangeText,
      onSubmitEditing,
      onSelectionChange,
      onEndEditing,
      onContentSizeChange,
      onScroll,
      onKeyPress: onKeyPressProp,
      selection,

      // Native-only props (pass through directly)
      keyboardAppearance,
      returnKeyType: returnKeyTypeProp,
      submitBehavior,
      blurOnSubmit,
      caretHidden,
      contextMenuHidden,
      selectTextOnFocus,
      secureTextEntry: secureTextEntryProp,
      maxFontSizeMultiplier,
      allowFontScaling,
      multiline: multilineProp,
      keyboardType: keyboardTypeProp,
      inputMode: inputModeProp,
      autoCapitalize: autoCapitalizeProp,
      autoCorrect: autoCorrectProp,
      autoFocusNative,
      textContentType,

      // iOS-only props
      clearButtonMode,
      clearTextOnFocus,
      enablesReturnKeyAutomatically,
      dataDetectorTypes,
      scrollEnabled,
      passwordRules,
      rejectResponderTermination,
      spellCheck,
      lineBreakStrategyIOS,
      lineBreakModeIOS,
      smartInsertDelete,
      inputAccessoryViewID,
      inputAccessoryViewButtonLabel,
      disableKeyboardShortcuts,

      // Android-only props
      importantForAutofill,
      disableFullscreenUI,
      inlineImageLeft,
      inlineImagePadding,
      returnKeyLabel,
      textBreakStrategy,
      textAlignVertical,
      verticalAlign,
      showSoftInputOnFocus,
      numberOfLines: numberOfLinesProp,

      // Web-only props to filter out
      // @ts-ignore
      dirname,
      min,
      max,
      minLength,
      multiple,
      name,
      pattern,
      required,
      step,
      render,

      // caretColor is web-only as a CSS prop; on native forward to
      // cursorColor (Android) + selectionColor (iOS+Android caret) unless
      // those are explicitly set.
      // @ts-ignore - caretColor is typed as web-only in core
      caretColor,
      cursorColor: cursorColorProp,
      selectionColor: selectionColorProp,

      ...rest
    } = props

    const type = inputType?.toLowerCase()
    const hidden = type === 'hidden'
    const caption = useNativeControlLabel(hidden ? undefined : id)
    const readOnly = readOnlyProp || editable === false
    // The platform and multiline hosts can replace one another. Keep the
    // draft with the logical editor, outside either host's lifetime.
    const bindingKey = JSON.stringify([id, name, rest.testID])
    const draft = React.useMemo<EditorDraft>(() => ({ key: bindingKey }), [bindingKey])
    const disabled = useConfiguration().fieldsetDisabled || ownDisabled
    const { ref, composedRef } = useNativeInputRef(forwardedRef)
    const { fontScale } = useWindowDimensions()

    // Convert web type to native props (if not explicitly overridden)
    const secureTextEntry = secureTextEntryProp ?? type === 'password'
    let keyboardType: RNTextInputProps['keyboardType'] = keyboardTypeProp ?? 'default'
    let inputMode: RNTextInputProps['inputMode'] = inputModeProp

    // only derive from type if native props weren't explicitly set
    if (!keyboardTypeProp && !inputModeProp) {
      switch (type) {
        case 'email':
          keyboardType = 'email-address'
          inputMode = 'email'
          break
        case 'tel':
          keyboardType = 'phone-pad'
          inputMode = 'tel'
          break
        case 'number': {
          const integer = Number.isInteger(Number(step)) && Number(step) > 0
          keyboardType = integer ? 'number-pad' : 'decimal-pad'
          inputMode = integer ? 'numeric' : 'decimal'
          break
        }
        case 'url':
          keyboardType = 'url'
          inputMode = 'url'
          break
        case 'search':
          inputMode = 'search'
          break
      }
    }

    // Use explicit returnKeyType if provided, otherwise convert enterKeyHint
    let returnKeyType: RNTextInputProps['returnKeyType'] = returnKeyTypeProp
    if (!returnKeyType && enterKeyHint) {
      switch (enterKeyHint) {
        case 'done':
          returnKeyType = 'done'
          break
        case 'go':
          returnKeyType = 'go'
          break
        case 'previous':
          if (isAndroid) returnKeyType = 'previous'
          break
        case 'next':
          returnKeyType = 'next'
          break
        case 'search':
          returnKeyType = 'search'
          break
        case 'send':
          returnKeyType = 'send'
          break
      }
    }

    // React Native cannot mask a multiline editor. Keep private text in a
    // single-line password host even when requested through TextArea.
    const multiline = secureTextEntry
      ? false
      : (multilineProp ?? (render === 'textarea' || (rows && rows > 1)))
    const numberOfLines = secureTextEntry ? undefined : (numberOfLinesProp ?? rows)

    // convert web-style autoCorrect string to native boolean
    const autoCorrect =
      autoCorrectProp === 'on'
        ? true
        : autoCorrectProp === 'off'
          ? false
          : autoCorrectProp

    // convert web-style autoCapitalize to native values
    const autoCapitalize =
      autoCapitalizeProp === 'on'
        ? 'sentences'
        : autoCapitalizeProp === 'off'
          ? 'none'
          : autoCapitalizeProp

    const platform = !hidden && shouldRenderNativePlatform(native)
    // Keep the existing renderer for public editor events and explicit selection.
    const requiresEditor =
      multiline ||
      returnKeyType != null ||
      selection != null ||
      props.maxLength != null ||
      onKeyDown ||
      onKeyPressProp ||
      onSubmitEditing ||
      onSelectionChange ||
      onEndEditing ||
      onContentSizeChange ||
      onScroll ||
      props.onFocus ||
      props.onBlur
    const host = hidden
      ? 'hidden'
      : !platform
        ? 'drawn'
        : requiresEditor
          ? 'plain'
          : 'system'

    if (isAndroid && (keyboardType === 'phone-pad' || inputMode === 'tel')) {
      // Only Material supplies its own password transformation for TYPE_CLASS_PHONE.
      if (host === 'system') keyboardType = 'phone-pad'
      else if (secureTextEntry) {
        keyboardType = 'default'
        inputMode = undefined
      }
    }

    // The active field outlives an individual renderer. Retire callbacks from
    // its old host before applying focus and the UTF-16 range on the new one.
    const listener = React.useMemo(
      () => ({
        draft,
        host: host as EditorDraft['host'],
        mounted: false,
        pendingFocus: false,
        range: undefined as EditorDraft['selection'],
      }),
      [draft, host]
    )
    React.useLayoutEffect(() => {
      const { draft, host } = listener
      listener.mounted = true
      if (hidden || disabled) {
        draft.focused = false
        listener.pendingFocus = false
        listener.range = undefined
      } else if (draft.focused && draft.host !== host) {
        // Fabric may still be mounting the new editor. Keep the old range
        // separate from the initial caret the replacement reports on focus.
        listener.pendingFocus = true
        listener.range = selection ? undefined : draft.selection
        draft.focused = false
      }
      draft.host = host
      return () => {
        listener.mounted = false
      }
    }, [listener, hidden, disabled, selection])

    // Standalone labels use the supplied id. Field.Label and Form use the
    // association's control id, even when the editor has no explicit id.
    const field = useFieldControl()
    const fieldId = field.ariaProps.id
    React.useEffect(() => {
      if ((!id && !fieldId) || disabled || field.disabled || hidden) return
      const focus = () => ref.current?.focus?.()
      const target = { focusAndSelect: focus, focus }
      const unregister = id ? registerFocusable(id, target) : undefined
      const unlink =
        fieldId && fieldId !== id ? registerFocusable(fieldId, target) : undefined
      return () => {
        unregister?.()
        unlink?.()
      }
    }, [id, fieldId, field.disabled, disabled, hidden, ref])

    // Some keyboards report a key press and a submit for the same Enter.
    // Keep the decision only for this editor and its next submit.
    const pendingEnter = React.useRef<boolean | undefined>(undefined)
    React.useLayoutEffect(() => {
      pendingEnter.current = undefined
    }, [draft, hidden, disabled, multiline])
    if (hidden) return null

    // Handle web onChange/onInput -> native onChangeText
    const handleChangeText = (text: string) => {
      if (!listener.mounted || disabled || readOnly) return
      pendingEnter.current = undefined
      if (rest.value === undefined) draft.text = text
      onChangeText?.(text)
      if (onChange) {
        onChange({ target: { value: text }, type: 'change' })
      }
      if (onInput) {
        onInput({ target: { value: text }, type: 'input' })
      }
    }

    const dispatchKey = (
      e: { defaultPrevented?: boolean; preventDefault?(): void },
      key: string
    ) => {
      const event = {
        key,
        type: 'keydown' as const,
        defaultPrevented: !!e.defaultPrevented,
        preventDefault() {
          event.defaultPrevented = true
          e.preventDefault?.()
        },
      }
      onKeyDown?.(event)
      return event.defaultPrevented
    }
    const handleKeyPress = (e: any) => {
      onKeyPressProp?.(e)
      pendingEnter.current = undefined
      const key = e.nativeEvent.key
      if (typeof key !== 'string' || !key) return
      const canceled = dispatchKey(e, key)
      if (key === 'Enter') pendingEnter.current = canceled
    }

    const handleSubmitEditing = (e: any) => {
      const canceled = pendingEnter.current
      pendingEnter.current = undefined
      if (disabled || e.defaultPrevented || (canceled ?? dispatchKey(e, 'Enter'))) return
      onSubmitEditing?.(e)
    }

    const finalProps: any = {
      ...rest,
      defaultValue: draft.text ?? rest.defaultValue,
      accessibilityLabel:
        rest.accessibilityLabel ?? rest['aria-label'] ?? label ?? caption,
      id,
      disabled,
      editable: !disabled && !readOnly,
      readOnly: !!readOnly || !!disabled,
      secureTextEntry,
      keyboardType,
      keyboardAppearance,
      inputMode,
      returnKeyType,
      multiline,
      numberOfLines,
      selection,
      autoComplete:
        autoComplete ?? (type === 'password' ? 'current-password' : undefined),
      autoFocus: autoFocusNative ?? autoFocus,

      // callbacks
      onChangeText: handleChangeText,
      onKeyPress: onKeyPressProp || onKeyDown ? handleKeyPress : undefined,
      onSubmitEditing: onKeyDown || onSubmitEditing ? handleSubmitEditing : undefined,
      onLayout: (e: any) => {
        if (listener.mounted && listener.pendingFocus && !disabled) {
          listener.pendingFocus = false
          ref.current?.focus()
        }
        rest.onLayout?.(e)
      },
      onFocus: (e: any) => {
        if (!listener.mounted || disabled) return
        draft.focused = true
        listener.pendingFocus = false
        const range = listener.range
        listener.range = undefined
        if (range && !selection) ref.current?.setSelection(range.start, range.end)
        rest.onFocus?.(e)
      },
      onBlur: (e: any) => {
        if (!listener.mounted) return
        listener.pendingFocus = false
        listener.range = undefined
        draft.focused = false
        rest.onBlur?.(e)
      },
      onSelectionChange: (e: any) => {
        if (!listener.mounted) return
        draft.selection = e.nativeEvent.selection
        onSelectionChange?.(e)
      },
      onEndEditing,
      onContentSizeChange,
      onScroll,

      // cross-platform native props
      submitBehavior,
      blurOnSubmit,
      caretHidden,
      contextMenuHidden,
      selectTextOnFocus,
      maxFontSizeMultiplier,
      allowFontScaling,
      autoCapitalize,
      autoCorrect,
      textContentType,

      // iOS-only props
      clearButtonMode,
      clearTextOnFocus,
      enablesReturnKeyAutomatically,
      dataDetectorTypes,
      scrollEnabled,
      passwordRules,
      rejectResponderTermination,
      spellCheck,
      lineBreakStrategyIOS,
      lineBreakModeIOS,
      smartInsertDelete,
      inputAccessoryViewID,
      inputAccessoryViewButtonLabel,
      disableKeyboardShortcuts,

      // Android-only props
      importantForAutofill,
      disableFullscreenUI,
      inlineImageLeft,
      inlineImagePadding,
      returnKeyLabel,
      textBreakStrategy,
      textAlignVertical,
      verticalAlign,
      showSoftInputOnFocus,

      // caretColor → cursorColor (Android) + selectionColor (iOS+Android),
      // unless the caller passed those explicitly.
      cursorColor: cursorColorProp ?? caretColor,
      selectionColor: selectionColorProp ?? caretColor,
    }

    // Native editor fallbacks bypass styled() and its CSS reset handling.
    if (finalProps.elevation === 'unset') delete finalProps.elevation
    if (getNativeCapabilities().platform === 'android' && finalProps.style) {
      const style = StyleSheet.flatten(finalProps.style)
      if (style?.elevation === 'unset') finalProps.style = { ...style, elevation: 0 }
      // Android rounds the measured EditText line independently of its Yoga
      // parent. Include the scaled line and field insets in the layout minimum.
      if (
        !multiline &&
        allowFontScaling !== false &&
        fontScale > 1 &&
        style?.height == null &&
        typeof style?.fontSize === 'number' &&
        typeof style.minHeight === 'number'
      ) {
        const scale =
          maxFontSizeMultiplier && maxFontSizeMultiplier >= 1
            ? Math.min(fontScale, maxFontSizeMultiplier)
            : fontScale
        const insets = [
          style.paddingTop,
          style.paddingBottom,
          style.borderTopWidth,
          style.borderBottomWidth,
        ].reduce((sum, value) => sum + (typeof value === 'number' ? value : 0), 0)
        const minimum = Math.ceil(style.fontSize * 1.5 * scale + insets)
        if (minimum > style.minHeight)
          finalProps.style = [finalProps.style, { minHeight: minimum }]
      }
    }
    if (type === 'password') finalProps.textContentType ??= 'password'
    if (readOnly) finalProps.selectTextOnFocus ??= true
    if (platform) {
      if (requiresEditor) {
        if (process.env.NODE_ENV !== 'production' && render !== 'textarea') {
          console.warn(
            '[ThestralUI] Input native cannot decorate multiline text, selection, length limits or editor events. Using the platform text editor.'
          )
        }
        return resolveControl('TextArea').kind === 'native' ? (
          <NativeTextInput
            key={draft.key}
            ref={composedRef}
            {...finalProps}
            accessibilityLabel={finalProps.accessibilityLabel ?? label}
          />
        ) : null
      }
      return (
        <SystemEditor
          key={draft.key}
          {...finalProps}
          label={label}
          fontScale={fontScale}
          draft={draft}
          ref={composedRef}
        />
      )
    }
    if (!guardDrawnControl('Input', 'same-style Input', 'same-style')) return null
    return <StyledInput key={draft.key} ref={composedRef} {...finalProps} />
  }
)

type SystemEditorHandle = Pick<
  TextInputInstance,
  | 'focus'
  | 'blur'
  | 'setSelection'
  | 'getNativeRef'
  | 'isFocused'
  | 'measure'
  | 'measureInWindow'
  | 'measureLayout'
>

type NativeEditor = {
  focus(binding: string): void
  blur(binding: string): void
  setSelection(binding: string, start: number, end: number): void
  getNativeRef: TextInputInstance['getNativeRef']
}

type EditorEvent<Name extends 'onFocus' | 'onBlur' | 'onSelectionChange'> = Parameters<
  NonNullable<RNTextInputProps[Name]>
>[0] & { nativeEvent: { stepContext: string } }

function SystemEditor({
  ref,
  draft,
  fontScale,
  ...props
}: RNTextInputProps & {
  ref?: React.Ref<SystemEditorHandle>
  draft: EditorDraft
  disabled?: boolean
  fontScale: number
  label?: string
}) {
  const scheme = useColorScheme()
  const binding = React.useId()
  const mounted = React.useRef(false)
  React.useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const field = React.useRef<NativeEditor>(null)
  const disabled = props.disabled
  React.useImperativeHandle(
    ref,
    () => ({
      focus: () => {
        if (!disabled) field.current?.focus(binding)
      },
      blur: () => field.current?.blur(binding),
      setSelection: (start, end) => {
        if (!disabled) field.current?.setSelection(binding, start, end)
      },
      isFocused: () => !!draft.focused,
      getNativeRef: () => field.current?.getNativeRef(),
      measure: (...args) => field.current?.getNativeRef()?.measure(...args),
      measureInWindow: (...args) =>
        field.current?.getNativeRef()?.measureInWindow(...args),
      measureLayout: (...args) => field.current?.getNativeRef()?.measureLayout(...args),
    }),
    [binding, disabled, draft]
  )
  const latest = React.useRef(0)
  const [edit, setEdit] = React.useState({
    value: props.defaultValue ?? '',
    textEventCount: 0,
  })
  const android = getNativeCapabilities().platform === 'android'
  const fieldLabel = useFieldInputLabel(props.label == null)
  const label = props.label ?? fieldLabel
  return (
    <Field
      ref={field}
      testID={android ? props.testID : undefined}
      accessible={false}
      onLayout={props.onLayout}
      style={[
        {
          width: '100%',
          maxWidth: '100%',
          // Material reserves one 24sp line plus the field's fixed insets.
          height: android
            ? (label ? 64 : 56) + Math.ceil(24 * Math.max(0, fontScale - 1))
            : 36,
        },
        props.style,
      ]}
      configuration={{
        kind: 'text',
        stepContext: binding,
        textEventCount: edit.textEventCount,
        value: props.value ?? edit.value,
        testID: props.testID,
        label: props['aria-label'] ?? props.accessibilityLabel ?? label,
        floatingLabel: android ? label : undefined,
        ...(!android && fieldLabel && { inlineLabel: true }),
        disabled: !!props.disabled,
        placeholder: props.placeholder,
        autoFocus: !!props.autoFocus,
        autoCorrect: props.autoCorrect,
        readOnly: props.readOnly,
        secureTextEntry: props.secureTextEntry,
        caretHidden: props.caretHidden,
        keyboardType: props.keyboardType,
        textContentType: props.textContentType,
        autoComplete:
          android &&
          (props.importantForAutofill === 'no' ||
            props.importantForAutofill === 'noExcludeDescendants')
            ? 'off'
            : props.autoComplete,
        ...(android && { dark: scheme === 'dark' }),
      }}
      onInputFocus={(event: EditorEvent<'onFocus'>) => {
        if (mounted.current && event.nativeEvent.stepContext === binding && !disabled)
          props.onFocus?.(event)
      }}
      onInputBlur={(event: EditorEvent<'onBlur'>) => {
        if (mounted.current && event.nativeEvent.stepContext === binding)
          props.onBlur?.(event)
      }}
      onInputSelection={(event: EditorEvent<'onSelectionChange'>) => {
        if (mounted.current && event.nativeEvent.stepContext === binding)
          props.onSelectionChange?.(event)
      }}
      onInputChange={({
        nativeEvent,
      }: {
        nativeEvent: { value: string; stepContext?: string; textEventCount?: number }
      }) => {
        if (
          !mounted.current ||
          (nativeEvent.stepContext != null && nativeEvent.stepContext !== binding)
        )
          return
        // A ref also orders multiple native events batched into one React render.
        const count = nativeEvent.textEventCount ?? latest.current + 1
        if (count <= latest.current) return
        latest.current = count
        const blocked = props.disabled || props.readOnly
        setEdit((previous) => ({
          value: blocked ? previous.value : nativeEvent.value,
          textEventCount: count,
        }))
        if (!blocked) props.onChangeText?.(nativeEvent.value)
      }}
    />
  )
}
