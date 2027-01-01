// HTML groups fields using optional qualifiers. Native hosts consume one
// purpose, without the section, billing/shipping or contact prefixes.
export function autofillField(hint: string) {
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

export const contentTypes = new Map<string, string>([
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

export type EditEvent = {
  nativeEvent: {
    type: 'beforeinput' | 'compositionstart' | 'compositionupdate' | 'compositionend'
    stepContext: string
    data: string
    range: { start: number; end: number }
  }
}

export const editHandlers = {
  beforeinput: 'onBeforeInput',
  compositionstart: 'onCompositionStart',
  compositionupdate: 'onCompositionUpdate',
  compositionend: 'onCompositionEnd',
} as const

export type EditorCallbacks = Partial<
  Record<
    (typeof editHandlers)[keyof typeof editHandlers],
    (event: EditEvent & { type: string; data: string }) => void
  >
>

type EditorProps = {
  value?: string
  testID?: string
  'aria-label'?: string
  accessibilityLabel?: string
  disabled?: boolean
  placeholder?: string
  autoFocus?: boolean
  autoCorrect?: boolean
  spellCheck?: boolean
  showSoftInputOnFocus?: boolean
  disableFullscreenUI?: boolean
  readOnly?: boolean
  selectTextOnFocus?: boolean
  secureTextEntry?: boolean
  caretHidden?: boolean
  inputMode?: string
  keyboardType?: string
  textContentType?: string
  autoComplete?: string
  importantForAutofill?: string
}
export function editorConfiguration(
  props: EditorProps,
  {
    android,
    binding,
    textEventCount,
    lastAccepted,
    label,
    fieldLabel,
    focusOnMount,
    scheme,
  }: {
    android: boolean
    binding: string
    textEventCount: number
    lastAccepted: string
    label: string | undefined
    fieldLabel: string | undefined
    focusOnMount: boolean
    scheme?: string | null
  }
) {
  return {
    kind: 'text',
    stepContext: binding,
    textEventCount,
    value: props.value ?? lastAccepted,
    testID: props.testID,
    label: props['aria-label'] ?? props.accessibilityLabel ?? label,
    floatingLabel: android ? label : undefined,
    ...(!android && props.inputMode === 'search' && { type: 'search' }),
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
      !android && props.keyboardType === 'numeric' ? 'decimal-pad' : props.keyboardType,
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
  }
}

type TextInputRegistry = {
  registerInput(host: object): void
  unregisterInput(host: object): void
  focusInput(host: object): void
  blurInput(host: object): void
  currentlyFocusedInput(): object | null
  blurTextInput(host: object | null): void
}

let releaseEditor: (() => void) | undefined

// Use the same registry as ScrollView and Keyboard.dismiss. Register before
// focus so a tap transferring to this editor can pass through ScrollView.
export function registerSystemEditor(host: object, dismiss: () => void) {
  const { TextInputState: state } = require('react-native/react-private-interface') as {
    TextInputState: TextInputRegistry
  }
  state.registerInput(host)

  // RN's standard blur command is for a native TextInput. Expo editors need
  // the command on their wrapper, including its current binding. Route that
  // one command only while this editor owns focus.
  let previous: TextInputRegistry['blurTextInput']
  function blurTextInput(target: object | null) {
    if (target !== host) return previous(target)
    if (state.currentlyFocusedInput() !== host) return
    onBlur()
    dismiss()
  }

  function onBlur() {
    if (releaseEditor !== onBlur) return
    releaseEditor = undefined
    if (state.blurTextInput === blurTextInput) state.blurTextInput = previous
    state.blurInput(host)
  }

  return {
    onFocus() {
      releaseEditor?.()
      state.focusInput(host)
      previous = state.blurTextInput
      state.blurTextInput = blurTextInput
      releaseEditor = onBlur
    },
    onBlur,
    unregister() {
      onBlur()
      state.unregisterInput(host)
    },
  }
}
