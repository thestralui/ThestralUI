import { useNativeControlLabel } from '@thestralui/web/internal-runtime'
import { guardDrawnControl, isAndroid } from '@thestralui/core'
import React from 'react'
import { nativeControlView } from '@thestralui/native'
import {
  TextInput,
  PixelRatio,
  useWindowDimensions,
  StyleSheet,
  type TextInputProps as RNTextInputProps,
} from 'react-native'
import type { TextInputInstance } from '@thestralui/react-native-types'
import {
  useConfiguration,
  useMessages,
  useThemeScheme,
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
import type {
  InputExtraProps as SharedInputExtraProps,
  InputTextContentType,
} from './types'

// HTML groups fields using optional qualifiers. Native hosts consume one
// purpose, without the section, billing/shipping or contact prefixes.
function autofillField(hint: string) {
  const tokens = hint.trim().split(/\s+/)
  if (tokens.length > 1 && tokens.at(-1)?.toLowerCase() === 'webauthn') tokens.pop()
  const field = tokens.pop() ?? ''
  if (
    tokens.some(
      (token) =>
        !/^(section-.+|shipping|billing|home|work|mobile|fax|pager)$/i.test(token)
    )
  )
    return hint
  return field
}

const contentTypes = new Map<string, InputTextContentType>([
  ['off', 'none'],
  ['none', 'none'],
  ['current-password', 'password'],
  ['password', 'password'],
  ['new-password', 'newPassword'],
  ['username', 'username'],
  ['one-time-code', 'oneTimeCode'],
  ['email', 'emailAddress'],
  ['tel', 'telephoneNumber'],
  ['tel-national', 'telephoneNumber'],
  ['url', 'URL'],
  ['name', 'name'],
  ['given-name', 'givenName'],
  ['family-name', 'familyName'],
  ['additional-name', 'middleName'],
  ['honorific-prefix', 'namePrefix'],
  ['honorific-suffix', 'nameSuffix'],
  ['nickname', 'nickname'],
  ['organization', 'organizationName'],
  ['organization-title', 'jobTitle'],
  ['street-address', 'fullStreetAddress'],
  ['address-line1', 'streetAddressLine1'],
  ['address-line2', 'streetAddressLine2'],
  ['address-level1', 'addressState'],
  ['address-level2', 'addressCity'],
  ['postal-code', 'postalCode'],
  ['country', 'countryName'],
  ['cc-number', 'creditCardNumber'],
  ['cc-name', 'creditCardName'],
  ['cc-exp', 'creditCardExpiration'],
  ['cc-exp-month', 'creditCardExpirationMonth'],
  ['cc-exp-year', 'creditCardExpirationYear'],
  ['cc-csc', 'creditCardSecurityCode'],
  ['cc-type', 'creditCardType'],
  ['cc-given-name', 'creditCardGivenName'],
  ['cc-family-name', 'creditCardFamilyName'],
  ['cc-additional-name', 'creditCardMiddleName'],
  ['bday', 'birthdate'],
  ['bday-day', 'birthdateDay'],
  ['bday-month', 'birthdateMonth'],
  ['bday-year', 'birthdateYear'],
])

// The Material bridge already translates the common login and contact
// fields. For the remaining HTML purposes it forwards AndroidX hint strings.
const materialHints = new Map<string, string>([
  ['name', 'personName'],
  ['given-name', 'personGivenName'],
  ['family-name', 'personFamilyName'],
  ['additional-name', 'personMiddleName'],
  ['honorific-prefix', 'personNamePrefix'],
  ['honorific-suffix', 'personNameSuffix'],
  ['street-address', 'streetAddress'],
  ['address-line1', 'streetAddress'],
  ['address-line2', 'extendedAddress'],
  ['address-level1', 'addressRegion'],
  ['address-level2', 'addressLocality'],
  ['address-level3', 'dependentLocality'],
  ['postal-code', 'postalCode'],
  ['country', 'addressCountry'],
  ['cc-number', 'creditCardNumber'],
  ['cc-csc', 'creditCardSecurityCode'],
  ['cc-exp', 'creditCardExpirationDate'],
  ['cc-exp-month', 'creditCardExpirationMonth'],
  ['cc-exp-year', 'creditCardExpirationYear'],
  ['tel-country-code', 'phoneCountryCode'],
  ['bday', 'birthDateFull'],
  ['bday-day', 'birthDateDay'],
  ['bday-month', 'birthDateMonth'],
  ['bday-year', 'birthDateYear'],
  ['sex', 'gender'],
])

function materialAutofill(hint?: string) {
  if (!hint) return hint
  const field = autofillField(hint)
  const key = field.toLowerCase()
  return materialHints.get(key) ?? (contentTypes.has(key) ? key : field)
}

type MobileKey = {
  shiftKey?: boolean
  altKey?: boolean
  metaKey?: boolean
  ctrlKey?: boolean
}

type MobileKeySource = {
  target?: unknown
  currentTarget?: unknown
  nativeEvent?: MobileKey
  defaultPrevented?: boolean
  preventDefault?(): void
}

type ClipboardHandler = `on${'Copy' | 'Cut' | 'Paste'}${'' | 'Capture'}`

export type InputExtraProps = Omit<
  SharedInputExtraProps,
  | ClipboardHandler
  | 'inlist'
  | 'onChange'
  | 'onInput'
  | 'onKeyDown'
  | 'onSelect'
  | 'onInvalid'
  | 'onScroll'
  | 'onKeyPress'
  | 'onFocus'
  | 'onBlur'
> &
  Pick<RNTextInputProps, 'onScroll' | 'onKeyPress' | 'onFocus' | 'onBlur'> & {
    children?: React.ReactNode
    onSelect?: RNTextInputProps['onSelectionChange']
    onInvalid?: (event: {
      type: 'invalid'
      target: { value: string; validity: ReturnType<typeof editorValidity> }
    }) => void
    onChange?: (event: { target: { value: string }; type: 'change' }) => void
    onInput?: (event: { target: { value: string }; type: 'input' }) => void
    onKeyDown?: (
      event: MobileKey &
        Pick<MobileKeySource, 'target' | 'currentTarget'> & {
          key: string
          type: 'keydown'
          readonly defaultPrevented: boolean
          preventDefault(): void
        }
    ) => void
  }

function editorValidity(
  value: string,
  {
    type,
    min,
    max,
    minLength,
    pattern,
    required,
  }: Pick<
    SharedInputExtraProps,
    'type' | 'min' | 'max' | 'minLength' | 'pattern' | 'required'
  >
) {
  const numeric = type?.toLowerCase() === 'number' && value !== ''
  const number = Number(value)
  const badInput = numeric && !Number.isFinite(number)
  const rangeUnderflow = numeric && min != null && min !== '' && number < Number(min)
  const rangeOverflow = numeric && max != null && max !== '' && number > Number(max)
  const valueMissing = !!required && !value
  const tooShort = !!value && minLength != null && value.length < minLength
  let patternMismatch = false
  if (value && pattern != null) {
    // Invalid expressions do not create a constraint, matching HTML inputs.
    try {
      patternMismatch = !new RegExp('^(?:' + pattern + ')$', 'u').test(value)
    } catch {
      patternMismatch = false
    }
  }
  return {
    valueMissing,
    badInput,
    rangeUnderflow,
    rangeOverflow,
    tooShort,
    patternMismatch,
    valid: !(
      valueMissing ||
      badInput ||
      rangeUnderflow ||
      rangeOverflow ||
      tooShort ||
      patternMismatch
    ),
  }
}

const Field = nativeControlView('Input')

type EditorDraft = {
  key: string
  text?: string
  focused?: boolean
  selection?: { start: number; end: number }
  host?: 'textInput' | 'system' | 'hidden'
}

const NativeTextInput: React.ComponentType<
  RNTextInputProps & React.RefAttributes<TextInputInstance>
> = TextInput

const StyledInput = styled(
  NativeTextInput,
  { ...styledBody[0], outlineWidth: 0 },
  { ...styledBody[1], neverSkipProps: { onKeyPress: 1 } }
)

// Resolve rows on the editor, after the Input hook subscribes to dimension
// changes. An outer TextArea skin may have already resolved its line height
// to points. It must not freeze the row height when Dynamic Type changes.
const StyledEditor = StyledInput.resolve((props, env) => {
  if (!props.multiline) return
  const style = StyleSheet.flatten(props.style)
  return resolveMultilineInputSize(
    {
      // Recover the outer skin's typography, without charging its default
      // padding and border against the authored row budget a second time.
      fontFamily: style?.fontFamily,
      fontSize: style?.fontSize,
      lineHeight:
        typeof style?.lineHeight === 'number'
          ? style.lineHeight + 'px'
          : style?.lineHeight,
      ...props,
    },
    env,
    PixelRatio.getFontScale()
  )
})

/**
 * A web-aligned input component for React Native.
 * @see — Docs https://github.com/roopism/thestralUI
 */
export type InputProps = GetProps<typeof Input>

export const Input = createStyledHOC(
  StyledInput,
  (
    props: Omit<GetProps<typeof StyledEditor>, keyof InputExtraProps> & InputExtraProps,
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
      onInvalid,
      onInput,
      onKeyDown,
      onChangeText,
      onSelect,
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
      min,
      max,
      minLength,
      name,
      pattern,
      required,
      step,
      render,

      // caretColor is web-only as a CSS prop; on native forward to
      // cursorColor (Android) + selectionColor (iOS+Android caret) unless
      // those are explicitly set.
      caretColor,
      cursorColor: cursorColorProp,
      selectionColor: selectionColorProp,

      ...rest
    } = props

    const type = inputType?.toLowerCase()
    const hidden = type === 'hidden' || !!rest.hidden
    const messages = useMessages()
    const caption = useNativeControlLabel(hidden ? undefined : id)
    const readOnly = readOnlyProp || editable === false
    // The platform and multiline hosts can replace one another. Keep the
    // draft with the logical editor, outside either host's lifetime.
    const bindingKey = JSON.stringify([id, name, rest.testID])
    const draft = React.useMemo<EditorDraft>(() => ({ key: bindingKey }), [bindingKey])
    const disabled = useConfiguration().fieldsetDisabled || ownDisabled || !!rest.inert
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
          // The unsigned iOS and Android number pads have no minus key.
          if (Number(min) < 0) break
          const integer =
            Number.isInteger(Number(step)) &&
            Number(step) > 0 &&
            Number.isInteger(Number(min ?? 0))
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
    const numberOfLines = multiline ? (rows ?? numberOfLinesProp) : undefined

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
    const field = useFieldControl()
    const fieldId = field.ariaProps.id
    const hasConstraints =
      required || min != null || max != null || minLength != null || pattern != null
    const direction = rest.direction ?? rest.dir
    // Addressable editors expose the bound focus bridge. Standalone refs
    // keep the complete React Native TextInput interface.
    const requiresEditor =
      submitBehavior != null ||
      blurOnSubmit != null ||
      props.nextFocusUp != null ||
      props.nextFocusDown != null ||
      props.nextFocusLeft != null ||
      props.nextFocusRight != null ||
      props.nextFocusForward != null ||
      (!isAndroid && (smartInsertDelete != null || disableKeyboardShortcuts != null)) ||
      (isAndroid && (inlineImageLeft != null || inlineImagePadding != null)) ||
      (!isAndroid && caretHidden === true) ||
      (!isAndroid && lineBreakModeIOS != null) ||
      inputAccessoryViewID != null ||
      inputAccessoryViewButtonLabel != null ||
      props.accessibilityHint != null ||
      props.accessibilityLabelledBy != null ||
      props['aria-labelledby'] != null ||
      props.nativeID != null ||
      props.accessibilityRole != null ||
      props.accessibilityState != null ||
      props['aria-invalid'] != null ||
      props.accessibilityElementsHidden != null ||
      props.importantForAccessibility != null ||
      props['aria-hidden'] != null ||
      props.accessible === false ||
      props.fontSize != null ||
      props.fontFamily != null ||
      props.fontWeight != null ||
      props.fontStyle != null ||
      props.color != null ||
      props.letterSpacing != null ||
      props.lineHeight != null ||
      hasConstraints ||
      autoCapitalize != null ||
      contextMenuHidden != null ||
      clearButtonMode != null ||
      clearTextOnFocus != null ||
      props.accessibilityLiveRegion != null ||
      direction != null ||
      props.textAlign != null ||
      props.writingDirection != null ||
      rest.inert ||
      onSelect ||
      (inputModeProp != null && !(isAndroid && inputModeProp === 'tel')) ||
      (forwardedRef != null && !multilineProp && !id && !fieldId) ||
      passwordRules != null ||
      rejectResponderTermination != null ||
      props.onAccessibilityAction ||
      props.onAccessibilityTap ||
      props.onMagicTap ||
      props.onAccessibilityEscape ||
      props.accessibilityActions != null ||
      props.placeholderTextColor != null ||
      selectionColorProp != null ||
      cursorColorProp != null ||
      caretColor != null ||
      enablesReturnKeyAutomatically != null ||
      returnKeyLabel != null ||
      keyboardAppearance != null ||
      allowFontScaling != null ||
      maxFontSizeMultiplier != null ||
      props.asChild ||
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
    // Both the drawn and undecorated paths reuse the same keyed StyledEditor.
    // Only transfer focus when React actually replaces the editor.
    const host = hidden ? 'hidden' : platform && !requiresEditor ? 'system' : 'textInput'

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
      // Material suppresses selection callbacks during controlled setText.
      // Keep the handoff range in sync even if the text grows again before
      // a multiline editor takes over.
      if (isAndroid && draft.host === 'system' && draft.selection && rest.value != null) {
        const length = String(rest.value).length
        draft.selection = {
          start: Math.min(draft.selection.start, length),
          end: Math.min(draft.selection.end, length),
        }
      }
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
    }, [listener, hidden, disabled, selection, rest.value])

    // Standalone labels use the supplied id. Field.Label and Form use the
    // association's control id, even when the editor has no explicit id.
    React.useEffect(() => {
      if ((!id && !fieldId) || hidden) return
      const focus = () => ref.current?.focus?.()
      const focusAndSelect = () => {
        focus()
        const text = rest.value ?? draft.text ?? rest.defaultValue ?? ''
        ref.current?.setSelection?.(0, String(text).length)
      }
      const target = { focusAndSelect, focus, disabled: disabled || field.disabled }
      const unregister = id ? registerFocusable(id, target) : undefined
      const unlink =
        fieldId && fieldId !== id ? registerFocusable(fieldId, target) : undefined
      return () => {
        unregister?.()
        unlink?.()
      }
    }, [
      id,
      fieldId,
      field.disabled,
      disabled,
      hidden,
      ref,
      rest.value,
      rest.defaultValue,
      draft,
    ])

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

    const dispatchKey = (e: MobileKeySource, key: string) => {
      const event = {
        key,
        target: e.target,
        currentTarget: e.currentTarget,
        shiftKey: e.nativeEvent?.shiftKey,
        metaKey: e.nativeEvent?.metaKey,
        altKey: e.nativeEvent?.altKey,
        ctrlKey: e.nativeEvent?.ctrlKey,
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
      if (hasConstraints && !readOnly) {
        const value = e.nativeEvent.text
        const validity = editorValidity(value, props)
        if (!validity.valid) {
          e.preventDefault?.()
          onInvalid?.({ type: 'invalid', target: { value, validity } })
          return
        }
      }
      onSubmitEditing?.(e)
    }

    const finalProps: any = {
      ...rest,
      ...((direction === 'rtl' || direction === 'ltr') && {
        writingDirection: rest.writingDirection ?? direction,
      }),
      value: rest.value == null ? undefined : String(rest.value),
      defaultValue:
        draft.text ?? (rest.defaultValue == null ? undefined : String(rest.defaultValue)),
      ...(rest.inert && {
        pointerEvents: 'none',
        accessibilityElementsHidden: true,
        importantForAccessibility: 'no-hide-descendants',
      }),
      ...(required && {
        accessibilityHint: [rest.accessibilityHint, messages['field.required']]
          .filter(Boolean)
          .join('. '),
      }),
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
      onSubmitEditing:
        hasConstraints || onKeyDown || onSubmitEditing ? handleSubmitEditing : undefined,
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
        onSelect?.(e)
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

    delete finalProps.dirname
    delete finalProps.multiple
    // Raw React Native styles may still contain a CSS reset.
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
    if (!isAndroid && autoComplete && finalProps.textContentType == null) {
      finalProps.textContentType = contentTypes.get(
        autofillField(autoComplete).toLowerCase()
      )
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
          <StyledEditor
            key={draft.key}
            ref={composedRef}
            {...finalProps}
            accessibilityLabel={finalProps.accessibilityLabel ?? label}
          />
        ) : null
      }
      return (
        <DecoratedEditor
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
    return <StyledEditor key={draft.key} ref={composedRef} {...finalProps} />
  }
)

type SystemEditorHandle = Pick<
  TextInputInstance,
  | 'clear'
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

type EditEvent = {
  nativeEvent: {
    type: 'beforeinput' | 'compositionstart' | 'compositionupdate' | 'compositionend'
    stepContext: string
    data: string
    range: { start: number; end: number }
  }
}

const editHandlers = {
  beforeinput: 'onBeforeInput',
  compositionstart: 'onCompositionStart',
  compositionupdate: 'onCompositionUpdate',
  compositionend: 'onCompositionEnd',
} as const

type EditorCallbacks = Partial<
  Record<
    (typeof editHandlers)[keyof typeof editHandlers],
    (event: EditEvent & { type: string; data: string }) => void
  >
>

function SystemEditor({
  ref,
  draft,
  fontScale,
  ...props
}: RNTextInputProps &
  EditorCallbacks & {
    ref?: React.Ref<SystemEditorHandle>
    draft: EditorDraft
    disabled?: boolean
    fontScale: number
    label?: string
  }) {
  const scheme = useThemeScheme()
  // Material requests focus on each false-to-true configuration change.
  // Hold the mount value for this editor, including across palette updates.
  const [focusOnMount] = React.useState(!!props.autoFocus)
  const [lineHeight, setLineHeight] = React.useState(36)
  const binding = React.useId()
  const mounted = React.useRef(false)
  React.useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const [lastAccepted, setAccepted] = React.useState(
    props.value ?? props.defaultValue ?? ''
  )
  if (props.value != null && props.value !== lastAccepted) setAccepted(props.value)
  const field = React.useRef<NativeEditor>(null)
  const disabled = props.disabled
  React.useImperativeHandle(
    ref,
    () => ({
      clear: () => {
        if (disabled || props.readOnly || props.value != null) return
        draft.text = ''
        setAccepted('')
      },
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
    [binding, disabled, draft, props.readOnly, props.value]
  )
  const latest = React.useRef(0)
  const [textEventCount, acknowledge] = React.useState(0)
  const android = getNativeCapabilities().platform === 'android'
  const fieldLabel = useFieldInputLabel(props.label == null)
  const label = props.label ?? fieldLabel
  return (
    <Field
      ref={field}
      accessible={false}
      onLayout={props.onLayout}
      pointerEvents={props.pointerEvents}
      style={[
        {
          width: '100%',
          maxWidth: '100%',
          // Material reserves one 24sp line plus the field's fixed insets.
          height: android
            ? (label ? 64 : 56) + Math.ceil(24 * Math.max(0, fontScale - 1))
            : lineHeight,
        },
        props.style,
      ]}
      configuration={{
        kind: 'text',
        stepContext: binding,
        textEventCount,
        value: props.value ?? lastAccepted,
        testID: props.testID,
        label: props['aria-label'] ?? props.accessibilityLabel ?? label,
        floatingLabel: android ? label : undefined,
        ...(!android && fieldLabel && { inlineLabel: true }),
        disabled: !!props.disabled,
        placeholder: props.placeholder,
        autoFocus: android ? focusOnMount : !!props.autoFocus,
        autoCorrect: props.autoCorrect,
        spellCheck: props.spellCheck,
        showSoftInputOnFocus: props.showSoftInputOnFocus,
        disableFullscreenUI: props.disableFullscreenUI,
        readOnly: props.readOnly,
        selectTextOnFocus: props.selectTextOnFocus,
        secureTextEntry: props.secureTextEntry,
        caretHidden: props.caretHidden,
        // React Native's numeric alias selects the iOS decimal keypad.
        keyboardType:
          !android && props.keyboardType === 'numeric'
            ? 'decimal-pad'
            : props.keyboardType,
        textContentType: props.textContentType,
        autoComplete:
          android &&
          (props.importantForAutofill === 'no' ||
            props.importantForAutofill === 'noExcludeDescendants')
            ? 'off'
            : android
              ? materialAutofill(props.autoComplete)
              : props.autoComplete,
        ...(android ? { dark: scheme === 'dark' } : { scheme }),
      }}
      onInputSize={
        android
          ? undefined
          : ({ nativeEvent }: { nativeEvent: { height: number } }) => {
              if (mounted.current && nativeEvent.height > 0)
                setLineHeight(Math.max(36, nativeEvent.height))
            }
      }
      onInputEdit={(event: EditEvent) => {
        const { stepContext, type, data } = event.nativeEvent
        if (!mounted.current || disabled || props.readOnly || stepContext !== binding)
          return
        const handler = props[editHandlers[type]]
        handler?.({ ...event, type, data })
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
        acknowledge(count)
        if (disabled || props.readOnly) return
        if (props.value == null) setAccepted(nativeEvent.value)
        props.onChangeText?.(nativeEvent.value)
      }}
    />
  )
}

// Resolve layout on the decoration without forwarding style shorthands to Expo.
const DecoratedEditor = styled(
  SystemEditor,
  { displayName: 'DecoratedInput' },
  {
    neverSkipProps: { onBeforeInput: 1 },
  }
)
