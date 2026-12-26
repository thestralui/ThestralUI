import type { GetProps } from '@thestralui/core'
import {
  createStyledHOC,
  getNativeCapabilities,
  isIos,
  isWeb,
  SystemLabel,
  styled,
  Text,
  useIsomorphicLayoutEffect,
  useEvent,
  useMessages,
  useConfiguration,
  View,
  withStaticProperties,
} from '@thestralui/core'
import { useFieldText, useErrorAnnouncement } from './useFieldText'
import type { FormFieldRegistration } from '@thestralui/form'
import { useFormRegistryContext } from '@thestralui/form'
import { focusFocusable } from '@thestralui/focusable'
import * as React from 'react'
import { fieldLabel, fieldText, floatsLabel, inlineLabelStyle } from './fieldStyle'
import {
  FieldControlContext,
  FieldStateContext,
  FieldStyledContext,
  useFieldControl,
  useFieldState,
} from './FieldContext'
import type {
  FieldControlContextValue,
  FieldControlRegistration,
  FieldDataProps,
  FieldState,
  FieldStyleState,
  FieldValidationMode,
  FieldValidator,
  FieldValidityData,
  FieldValidityState,
} from './types'
import {
  createDefaultValidityState,
  createValidationCommitter,
  getValidationResult,
  isFilled,
  normalizeNativeValidity,
  shouldValidateOnChange,
} from './validation'

const fieldStateVariants = {
  valid: { true: {} },
  invalid: { true: {} },
  touched: { true: {} },
  dirty: { true: {} },
  filled: { true: {} },
  focused: { true: {} },
  disabled: { true: {} },
} as const

export const FieldFrame = styled(View, {
  displayName: 'Field',
  context: FieldStyledContext,
  variants: fieldStateVariants,
})

export const FieldLabelFrame = styled(Text, {
  displayName: 'FieldLabel',
  ...fieldLabel,
  render: 'label',
  context: FieldStyledContext,
  variants: fieldStateVariants,
})

export const FieldDescriptionFrame = styled(Text, {
  displayName: 'FieldDescription',
  ...fieldText,
  render: 'p',
  context: FieldStyledContext,
  variants: fieldStateVariants,
})

export const FieldErrorFrame = styled(Text, {
  displayName: 'FieldError',
  ...fieldText,
  render: 'span',
  context: FieldStyledContext,
  variants: fieldStateVariants,
})

export const FieldItemFrame = styled(View, {
  displayName: 'FieldItem',
  context: FieldStyledContext,
  variants: fieldStateVariants,
})

const validityKeys: Array<Exclude<keyof FieldValidityState, 'valid'>> = [
  'badInput',
  'customError',
  'patternMismatch',
  'rangeOverflow',
  'rangeUnderflow',
  'stepMismatch',
  'tooLong',
  'tooShort',
  'typeMismatch',
  'valueMissing',
]

type AssociationContextValue = {
  declaredIds?: Set<string>
  controlId: string
  defaultControlId: string
  labelId?: string
  labelText?: string
  messageIds: string[]
  messageTexts: string[]
  registerControlId: (id: string) => () => void
  registerLabel: (id: string, text?: string, plain?: boolean) => () => void
  registerEditor: () => () => void
  embeddedLabel?: string
  horizontal: boolean
  registerMessage: (id: string, text: React.RefObject<string | undefined>) => () => void
  refreshMessage: () => void
}

const AssociationContext = React.createContext<AssociationContextValue | null>(null)
const FieldRootContext = React.createContext<FieldRootContextValue | null>(null)
const FieldItemContext = React.createContext(false)

type FieldRootContextValue = {
  state: FieldState
  validityData: FieldValidityData
  name?: string
  registerControl: (registration: FieldControlRegistration) => () => void
  focusControl: (id: string) => void
  onFocus: (id: string) => void
  onBlur: (id: string, value?: unknown) => void
  onChange: (id: string, value: unknown) => void
  onDisabledChange: () => void
}

function useFieldChildren(children: React.ReactNode) {
  // A generator can be consumed only once. Give both accessibility extraction
  // and React the same materialized children even when registration rerenders.
  return React.useMemo(() => {
    if (
      children &&
      typeof children === 'object' &&
      !Array.isArray(children) &&
      Symbol.iterator in children
    )
      return Array.from(children)
    return children
  }, [children])
}

function inlineText(children: React.ReactNode): string {
  if (
    typeof children === 'string' ||
    typeof children === 'number' ||
    typeof children === 'bigint'
  )
    return String(children)
  if (React.isValidElement<{ children?: React.ReactNode }>(children))
    return inlineText(children.props.children)
  return Array.isArray(children) ? children.map(inlineText).join('') : ''
}

function getText(children: React.ReactNode): string | undefined {
  return inlineText(children).trim() || undefined
}

function useAssociation(
  prefix: string,
  horizontal: boolean,
  parent?: AssociationContextValue | null
) {
  const defaultControlId = `${prefix}-control`
  const [controls] = React.useState(() => new Map<symbol, string>())
  const [labels] = React.useState(
    () => new Map<symbol, { id: string; text?: string; plain?: boolean }>()
  )
  const [editors] = React.useState(() => new Map<symbol, boolean>())
  const [descriptions] = React.useState(
    () => new Map<symbol, { id: string; text: React.RefObject<string | undefined> }>()
  )
  const [, update] = React.useReducer((value) => value + 1, 0)

  function register<T>(entries: Map<symbol, T>, value: T) {
    const source = Symbol()
    entries.set(source, value)
    update()
    return () => {
      entries.delete(source)
      update()
    }
  }

  const registerWithParent = parent?.registerControlId
  const registerControlId = React.useCallback(
    (id: string) => {
      const detach = register(controls, id)
      const detachParent = isWeb ? registerWithParent?.(id) : undefined
      return () => {
        detach()
        detachParent?.()
      }
    },
    [controls, registerWithParent]
  )
  const registerLabel = React.useCallback(
    (id: string, text?: string, plain?: boolean) => register(labels, { id, text, plain }),
    [labels]
  )
  const registerEditor = React.useCallback(() => register(editors, true), [editors])
  const registerMessage = React.useCallback(
    (id: string, text: React.RefObject<string | undefined>) =>
      register(descriptions, { id, text }),
    [descriptions]
  )

  const controlId = Array.from(controls.values()).at(isWeb ? 0 : -1) ?? defaultControlId
  const captions = Array.from(labels.values())
  const label = captions[0]
  const messages = Array.from(descriptions.values())

  return {
    controlId,
    defaultControlId,
    labelId:
      [parent?.labelId, ...captions.map((caption) => caption.id)]
        .filter(Boolean)
        .join(' ') || undefined,
    labelText:
      [parent?.labelText, ...captions.map((caption) => caption.text)]
        .filter(Boolean)
        .join(' ') || undefined,
    messageIds: Array.from(
      new Set([...(parent?.messageIds ?? []), ...messages.map((message) => message.id)])
    ),
    messageTexts: [
      ...(parent?.messageTexts ?? []),
      ...messages.flatMap((message) =>
        message.text.current ? [message.text.current] : []
      ),
    ],
    registerControlId,
    registerLabel,
    registerEditor,
    horizontal,
    embeddedLabel:
      editors.size === 1 && labels.size === 1 && label?.plain ? label.text : undefined,
    registerMessage,
    refreshMessage: update,
  } satisfies AssociationContextValue
}

function useMessage(
  association: AssociationContextValue,
  id: string,
  text: string | undefined,
  visible = true
) {
  const { registerMessage, refreshMessage } = association
  const value = React.useRef(text)
  const declared = association.declaredIds?.has(id)
  useIsomorphicLayoutEffect(() => {
    if (visible && !declared) return registerMessage(id, value)
  }, [registerMessage, declared, id, visible])
  useIsomorphicLayoutEffect(() => {
    if (value.current === text) return
    value.current = text
    if (visible && !declared) refreshMessage()
  }, [declared, refreshMessage, text, visible])
}

// Give declarative parts stable IDs before effects register them. Nested
// items own a separate association and inherit the enclosing descriptions.
function associateParts(
  children: React.ReactNode,
  prefix: string,
  association: AssociationContextValue,
  state: FieldState,
  disabled = state.disabled
) {
  if (!isWeb) return children
  let index = 0
  function visit(nodes: React.ReactNode): React.ReactNode {
    return React.Children.map(nodes, (child) => {
      if (
        !React.isValidElement<{
          id?: string
          children?: React.ReactNode
          match?: FieldErrorProps['match']
        }>(child)
      )
        return child
      if (child.type === React.Fragment)
        return React.cloneElement(child, {}, visit(child.props.children))
      const type = child.type as { staticConfig?: { displayName?: string } }
      const name = type.staticConfig?.displayName
      const label = child.type === FieldLabel || name === 'FieldLabel'
      const description = child.type === FieldDescription || name === 'FieldDescription'
      const error = child.type === FieldError || name === 'FieldError'
      if (!label && !description && !error) return child
      const id = child.props.id ?? `${prefix}-part-${index++}`
      // Direct web parts already have an ordered association. Registering
      // them again after commit would prepend the last label on the client.
      ;(association.declaredIds ??= new Set()).add(id)
      const match = child.props.match
      if (label) {
        association.labelId = Array.from(
          new Set([...(association.labelId?.split(' ') ?? []), id])
        ).join(' ')
      } else if (
        description ||
        match === true ||
        (!disabled &&
          match !== false &&
          (typeof match === 'string' ? state.validity[match] : state.valid === false))
      ) {
        if (!association.messageIds.includes(id)) association.messageIds.push(id)
      }
      return React.cloneElement(child, { id })
    })
  }
  return visit(children)
}

// A native editor can own the label only when the association is unambiguous.
// Custom labels keep their own content, press handlers and style.
export function useFieldInputLabel(automatic: boolean) {
  const association = React.useContext(AssociationContext)
  const register = association?.registerEditor
  useIsomorphicLayoutEffect(() => {
    if (automatic) return register?.()
  }, [automatic, register])
  return automatic && (floatsLabel || association?.horizontal)
    ? association?.embeddedLabel
    : undefined
}

function getStyleState(state: FieldState, disabled = state.disabled): FieldStyleState {
  return {
    valid: state.valid === true,
    invalid: state.valid === false,
    touched: state.touched,
    dirty: state.dirty,
    filled: state.filled,
    focused: state.focused,
    disabled,
  }
}

function getDataProps(state: FieldState, disabled = state.disabled): FieldDataProps {
  const data: FieldDataProps = {}
  if (isWeb) {
    const flags = getStyleState(state, disabled)
    let name: keyof FieldStyleState
    for (name in flags) data[`data-${name}`] = flags[name] ? '' : undefined
  }
  return data
}

function useControlContext(
  root: FieldRootContextValue,
  association: AssociationContextValue,
  itemDisabled = false,
  setItemDisabled?: (disabled: boolean) => void
) {
  const { registerControlId } = association
  const { registerControl: registerWithRoot } = root
  const disabled = root.state.disabled || itemDisabled
  const { defaultControlId } = association
  const reportedDisabled = React.useRef(false)
  const registrationDisabledRef = React.useRef(itemDisabled)
  const { onDisabledChange } = root
  useIsomorphicLayoutEffect(() => {
    if (registrationDisabledRef.current !== itemDisabled) {
      registrationDisabledRef.current = itemDisabled
      onDisabledChange()
    }
  }, [itemDisabled, onDisabledChange])
  const registerControl = React.useCallback(
    (registration: FieldControlRegistration) => {
      const id = registration.id ?? defaultControlId
      const unregisterId = registerControlId(id)
      const nextRegistration = {
        ...registration,
        id,
        get required() {
          return registration.required
        },
        get disabled() {
          return (
            registrationDisabledRef.current ||
            reportedDisabled.current ||
            registration.disabled
          )
        },
      }
      const unregisterControl = registerWithRoot(nextRegistration)

      return () => {
        unregisterControl()
        unregisterId()
      }
    },
    [defaultControlId, registerControlId, registerWithRoot]
  )

  return React.useMemo<FieldControlContextValue>(
    () => ({
      name: root.name,
      disabled,
      ariaProps: {
        id: association.controlId,
        'aria-invalid': !disabled && root.state.valid === false ? true : undefined,
        ...(isWeb
          ? {
              'aria-labelledby': association.labelId,
              'aria-describedby': association.messageIds.join(' ') || undefined,
            }
          : {
              accessibilityLabel: association.labelText,
              accessibilityHint: association.messageTexts.join(' ') || undefined,
              accessibilityState: disabled ? { disabled: true } : undefined,
            }),
      },
      dataProps: getDataProps(root.state, disabled),
      // Only the web editor adapter passes an explicit ID. A native editor
      // can pass its own event or change details in the same argument slot.
      onFocus: (id = association.controlId) =>
        root.onFocus(isWeb ? id : association.controlId),
      onBlur: (value, id = association.controlId) =>
        root.onBlur(isWeb ? id : association.controlId, value),
      onChange: (value, id = association.controlId) =>
        root.onChange(isWeb ? id : association.controlId, value),
      onDisabledChange: (nextDisabled) => {
        reportedDisabled.current = nextDisabled
        setItemDisabled?.(nextDisabled)
        onDisabledChange()
      },
      registerControl,
    }),
    [
      association.controlId,
      association.labelId,
      association.labelText,
      association.messageIds,
      association.messageTexts,
      disabled,
      setItemDisabled,
      onDisabledChange,
      registerControl,
      root,
    ]
  )
}

function getRegistrationValue(registration?: FieldControlRegistration) {
  return registration?.getValue ? registration.getValue() : registration?.value
}

function getInput(registration: FieldControlRegistration) {
  return registration.inputRef?.current
}

function canValidateInput(input: any): input is {
  disabled?: boolean
  willValidate?: boolean
  validity: ValidityState
  validationMessage: string
  setCustomValidity: (message: string) => void
} {
  return Boolean(
    input &&
    input.validity &&
    typeof input.setCustomValidity === 'function' &&
    !input.disabled
  )
}

function isEligibleInput(input: any, formElement: HTMLFormElement | null) {
  if (input.matches?.(':disabled')) {
    return false
  }
  if (!formElement || input.form === formElement) {
    return true
  }
  return input.form === null && !input.hasAttribute?.('form')
}

function isEligibleRegistration(
  registration: FieldControlRegistration,
  formElement: HTMLFormElement | null
) {
  if (registration.disabled) {
    return false
  }
  const input = getInput(registration)
  if (isWeb && input && (input.disabled || input.matches?.(':disabled'))) return false
  return !canValidateInput(input) || isEligibleInput(input, formElement)
}

function getNativeValidity(input: any, showValueMissing: boolean) {
  const state = createDefaultValidityState(true)

  for (const key of validityKeys) {
    state[key] = Boolean(input.validity[key])
  }
  state.valid = Boolean(input.validity.valid)

  return normalizeNativeValidity(state, showValueMissing)
}

function hasValidityError(state: FieldValidityState) {
  return state.valid === false
}

function sameValue(a: unknown, b: unknown) {
  return (
    Object.is(a, b) ||
    (Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((value, index) => Object.is(value, b[index])))
  )
}

type FieldExtraProps = {
  name?: string
  disabled?: boolean
  invalid?: boolean
  validate?: FieldValidator
  validationMode?: FieldValidationMode
  validationDebounceTime?: number
}

export type FieldProps = Omit<GetProps<typeof FieldFrame>, keyof FieldExtraProps> &
  FieldExtraProps

const FieldComponent = createStyledHOC(
  FieldFrame,
  function Field(
    {
      name: nameProp,
      disabled: ownDisabled = false,
      invalid = false,
      validate,
      validationMode: validationModeProp,
      validationDebounceTime = 0,
      children,
      ...fieldProps
    }: FieldProps,
    forwardedRef
  ) {
    const messages = useMessages()
    const disabledProp = useConfiguration().fieldsetDisabled || ownDisabled
    const form = useFormRegistryContext()
    const {
      clearErrors: clearFormErrors,
      errors: formErrors,
      formElementRef,
      getValues: getFormValues,
      registerField: registerFormField,
      submitAttemptedRef,
      validationMode: formValidationMode,
    } = form
    const reactId = React.useId().replace(/:/g, '')
    const association = useAssociation(
      `field-${reactId}`,
      fieldProps.flexDirection === 'row'
    )
    const fieldId = `field-${reactId}`
    const controlsRef = React.useRef(new Map<symbol, FieldControlRegistration>())
    const activeValidationControlRef = React.useRef<FieldControlRegistration | undefined>(
      undefined
    )
    const emptyControlRef = React.useRef(null)
    const formValidityDataRef = React.useRef({
      state: {
        valid: null as boolean | null,
      },
    })
    const initialValueRef = React.useRef<unknown>(undefined)
    const hasInitialValueRef = React.useRef(false)
    const valueRef = React.useRef<unknown>(undefined)
    const focusedId = React.useRef<string | null>(null)
    const drafts = React.useRef(new Map<string, unknown>())
    // Adapters may cache an uncontrolled text value until the next edit.
    // The browser can restore the actual editor without firing input events.
    const resetValues = React.useRef(
      new Map<FieldControlRegistration, { draft: unknown; restored: string }>()
    )
    const editedRef = React.useRef(false)
    const debounceRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const [registeredName, setRegisteredName] = React.useState<string>()
    const [controlDisabled, setControlDisabled] = React.useState(false)
    const [touched, setTouched] = React.useState(false)
    const [dirty, setDirty] = React.useState(false)
    const [filled, setFilled] = React.useState(false)
    const [focused, setFocused] = React.useState(false)
    const [currentValue, setCurrentValue] = React.useState<unknown>(undefined)
    const [validityData, setValidityData] = React.useState<FieldValidityData>({
      state: createDefaultValidityState(),
      error: '',
      errors: [],
      value: undefined,
      initialValue: undefined,
    })
    const validityDataRef = React.useRef(validityData)
    validityDataRef.current = validityData
    const effectiveName = nameProp ?? registeredName
    const effectiveNameRef = React.useRef(effectiveName)
    effectiveNameRef.current = effectiveName
    const disabled = disabledProp || controlDisabled
    const disabledRef = React.useRef(disabled)
    disabledRef.current = disabled
    const validationMode = validationModeProp ?? formValidationMode
    const externalError =
      effectiveName && Object.hasOwn(formErrors, effectiveName)
        ? formErrors[effectiveName]
        : undefined
    const externalErrors = React.useMemo(
      () =>
        (Array.isArray(externalError) ? externalError : [externalError]).filter(
          (message): message is string => !!message?.trim()
        ),
      [externalError]
    )
    const externallyInvalid = invalid || externalErrors.length > 0
    const invalidRef = React.useRef(invalid)
    invalidRef.current = invalid
    const valid = disabled ? null : externallyInvalid ? false : validityData.state.valid
    // Form reads the current server errors itself, including same-event edits.
    formValidityDataRef.current.state.valid = disabled
      ? null
      : invalid
        ? false
        : validityData.state.valid
    const errors = React.useMemo(
      () =>
        disabled ? [] : externalErrors.length ? externalErrors : validityData.errors,
      [disabled, externalErrors, validityData.errors]
    )
    const error = errors[0] ?? ''

    const state = React.useMemo<FieldState>(
      () => ({
        name: effectiveName,
        value: currentValue,
        error,
        errors,
        validity: disabled
          ? createDefaultValidityState()
          : { ...validityData.state, valid },
        valid,
        touched,
        dirty,
        filled,
        focused,
        disabled,
      }),
      [
        dirty,
        disabled,
        currentValue,
        effectiveName,
        error,
        errors,
        filled,
        focused,
        touched,
        valid,
        validityData.state,
      ]
    )
    const stateRef = React.useRef(state)
    stateRef.current = state

    const publishValidityRef = React.useRef<(data: FieldValidityData) => void>(() => {})
    const validationCommitterRef = React.useRef<
      ReturnType<typeof createValidationCommitter<FieldValidityData>> | undefined
    >(undefined)
    if (!validationCommitterRef.current) {
      validationCommitterRef.current = createValidationCommitter((data) => {
        publishValidityRef.current(data)
      })
    }

    const getActiveControl = React.useCallback(() => {
      let active: FieldControlRegistration | undefined
      for (const registration of controlsRef.current.values()) {
        if (!isEligibleRegistration(registration, formElementRef.current)) {
          continue
        }
        active = registration
      }
      return active
    }, [formElementRef])

    const readControl = React.useCallback((control: FieldControlRegistration) => {
      // A getter is authoritative even for an explicit null or undefined.
      if (control.getValue) {
        const value = control.getValue()
        const reset = resetValues.current.get(control)
        if (reset && Object.is(value, reset.draft)) return reset.restored
        return value
      }
      return control.id && drafts.current.has(control.id)
        ? drafts.current.get(control.id)
        : control.value
    }, [])

    const readField = React.useCallback(() => {
      if (!controlsRef.current.size) return valueRef.current
      const values: unknown[] = []
      for (const control of controlsRef.current.values()) {
        if (isEligibleRegistration(control, formElementRef.current)) {
          values.push(readControl(control))
        }
      }
      return values.length > 1 ? values : values[0]
    }, [formElementRef, readControl])

    const getRepresentativeControl = React.useCallback(
      (showValueMissing = true) => {
        let fallback: FieldControlRegistration | undefined

        for (const registration of controlsRef.current.values()) {
          const input = getInput(registration)
          if (!isEligibleRegistration(registration, formElementRef.current)) {
            continue
          }
          fallback ??= registration
          if (
            canValidateInput(input)
              ? input.willValidate !== false &&
                !input.validity.valid &&
                !getNativeValidity(input, showValueMissing).valid
              : registration.required && !isFilled(readControl(registration))
          ) {
            return registration
          }
        }

        return fallback ?? getActiveControl()
      },
      [formElementRef, getActiveControl, readControl]
    )

    // The validity API has a single message slot per control. Track exactly
    // what this Field wrote so a later browser check never consumes our own
    // error as a new rule, or clears another validator's message.
    const ownedError = React.useRef<{ input: HTMLInputElement; message: string } | null>(
      null
    )
    const clearCustomValidity = React.useCallback(() => {
      const previous = ownedError.current
      if (!previous) return
      const { input, message } = previous
      if (
        input.validity.customError &&
        input.validationMessage === message &&
        isEligibleInput(input, formElementRef.current)
      ) {
        input.setCustomValidity('')
      }
      ownedError.current = null
    }, [formElementRef])

    const setCustomValidity = React.useCallback(
      (message: string) => {
        const control = activeValidationControlRef.current
        if (!control || !isEligibleRegistration(control, formElementRef.current)) return
        const input = getInput(control)
        if (
          !canValidateInput(input) ||
          input.willValidate === false ||
          input.validity.customError
        )
          return
        input.setCustomValidity(message)
        ownedError.current = { input: input as HTMLInputElement, message }
      },
      [formElementRef]
    )

    const publishValidity = React.useCallback(
      (data: FieldValidityData) => {
        if (data.state.customError) {
          setCustomValidity(data.errors.join('\n'))
        } else {
          clearCustomValidity()
        }
        formValidityDataRef.current.state.valid = disabledRef.current
          ? null
          : invalidRef.current
            ? false
            : data.state.valid
        validityDataRef.current = data
        setCurrentValue(() => data.value)
        setValidityData(data)
      },
      [clearCustomValidity, setCustomValidity]
    )
    publishValidityRef.current = publishValidity

    const validateValue = React.useCallback(
      (value: unknown, submit = false, fromChange = false) => {
        if (disabledRef.current) return
        if (debounceRef.current) {
          clearTimeout(debounceRef.current)
          debounceRef.current = undefined
        }

        const showValueMissing = editedRef.current || submit || submitAttemptedRef.current

        clearCustomValidity()

        const representative = getRepresentativeControl(showValueMissing)
        activeValidationControlRef.current = representative
        const input = representative && getInput(representative)
        let nativeState = createDefaultValidityState(true)
        let nativeMessage = ''

        if (canValidateInput(input)) {
          if (input.willValidate !== false) {
            nativeState = getNativeValidity(input, showValueMissing)
            nativeMessage = nativeState.valid === false ? input.validationMessage : ''
          }
        } else if (
          representative?.required &&
          showValueMissing &&
          !isFilled(readControl(representative))
        ) {
          nativeState = {
            ...createDefaultValidityState(false),
            valueMissing: true,
          }
          nativeMessage = messages['field.required']
        }

        const missingSuppressed =
          !showValueMissing &&
          (canValidateInput(input)
            ? input.validity.valueMissing && nativeState.valid
            : representative?.required && !isFilled(readControl(representative)))
        const initialValue = initialValueRef.current
        const makeValidityData = (customErrors: string[]): FieldValidityData => {
          if (customErrors.length) {
            return {
              state: {
                ...nativeState,
                valid: false,
                customError: true,
              },
              error: customErrors[0] ?? '',
              errors: customErrors,
              value,
              initialValue,
            }
          }

          if (hasValidityError(nativeState)) {
            return {
              state: nativeState,
              error: nativeMessage,
              errors: nativeMessage ? [nativeMessage] : [],
              value,
              initialValue,
            }
          }

          return {
            state: createDefaultValidityState(missingSuppressed ? null : true),
            error: '',
            errors: [],
            value,
            initialValue,
          }
        }

        if (nativeMessage && !fromChange) {
          validationCommitterRef.current!.run(makeValidityData([]))
          return
        }

        const result = validate
          ? getValidationResult(validate, value, getFormValues())
          : []

        if (result instanceof Promise) {
          const pending = validationCommitterRef.current!.run(
            result.then(makeValidityData, (reason: unknown) => {
              const message =
                reason instanceof Error ? reason.message : String(reason ?? '')
              return makeValidityData([message])
            })
          )
          // An edit, unmount or newer validation can supersede a pending submit.
          return Promise.resolve(pending).then((data) => validityDataRef.current === data)
        } else {
          validationCommitterRef.current!.run(makeValidityData(result))
        }
      },
      [
        clearCustomValidity,
        getFormValues,
        getRepresentativeControl,
        readControl,
        messages,
        submitAttemptedRef,
        validate,
      ]
    )

    const cancelValidation = React.useCallback(() => {
      validationCommitterRef.current?.invalidate()
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
        debounceRef.current = undefined
      }
    }, [])

    const syncControls = React.useCallback(() => {
      cancelValidation()
      activeValidationControlRef.current = undefined
      const active = getActiveControl()
      const value = active ? readControl(active) : undefined
      valueRef.current = value
      setCurrentValue(() => value)
      setFilled(isFilled(value))
      if (!nameProp) setRegisteredName(active?.name)
      if (active && !hasInitialValueRef.current) {
        hasInitialValueRef.current = true
        initialValueRef.current = value
        validityDataRef.current = { ...validityDataRef.current, initialValue: value }
        setValidityData(validityDataRef.current)
      }
      setControlDisabled(controlsRef.current.size > 0 && !active)
    }, [cancelValidation, getActiveControl, nameProp, readControl])

    const registerControl = React.useCallback(
      (registration: FieldControlRegistration) => {
        const source = Symbol()
        controlsRef.current.set(source, registration)
        syncControls()

        return () => {
          controlsRef.current.delete(source)
          resetValues.current.delete(registration)
          if (registration.id) drafts.current.delete(registration.id)
          if (focusedId.current === registration.id) {
            focusedId.current = null
            setFocused(false)
          }
          syncControls()
        }
      },
      [syncControls]
    )

    // Controlled adapters can publish a new getter value in a passive effect.
    // Read after their effects, once per owner update. Rereading after our own
    // state change would loop for getters that return a fresh array.
    React.useEffect(() => {
      const active = getActiveControl()
      if (!active?.getValue) return
      const value = readControl(active)
      if (active.id) drafts.current.delete(active.id)
      if (Object.is(value, valueRef.current)) return
      valueRef.current = value
      setCurrentValue(() => value)
      setFilled(isFilled(value))
    }, [children, getActiveControl, readControl])

    const onFocus = React.useCallback((id: string) => {
      focusedId.current = id
      setFocused(true)
    }, [])

    const commitEdit = React.useCallback(
      (id: string, value: unknown) => {
        for (const control of resetValues.current.keys()) {
          if (control.id === id) resetValues.current.delete(control)
        }
        drafts.current.set(id, value)
        valueRef.current = value
        setCurrentValue(() => value)
        editedRef.current = true
        cancelValidation()
        setDirty(!sameValue(value, initialValueRef.current))
        setFilled(isFilled(value))
        clearFormErrors(effectiveNameRef.current)
        if (stateRef.current.valid !== null) {
          clearCustomValidity()
          publishValidity({
            state: createDefaultValidityState(),
            error: '',
            errors: [],
            value,
            initialValue: initialValueRef.current,
          })
        }
      },
      [cancelValidation, clearFormErrors, clearCustomValidity, publishValidity]
    )

    const onBlur = React.useCallback(
      (id: string, value = valueRef.current) => {
        if (focusedId.current && focusedId.current !== id) return
        focusedId.current = null
        // A group may have a different last-registered value. Merely leaving
        // an untouched member must not mark the whole group as edited.
        let previous = valueRef.current
        if (isWeb && controlsRef.current.size > 1) {
          for (const control of controlsRef.current.values()) {
            if (control.id === id) {
              previous = readControl(control)
              break
            }
          }
        }
        if (!sameValue(value, previous)) commitEdit(id, value)
        setTouched(true)
        setFocused(false)
        if (validationMode === 'onBlur') {
          validateValue(value)
        }
      },
      [commitEdit, readControl, validateValue, validationMode]
    )

    const onChange = React.useCallback(
      (id: string, value: unknown) => {
        commitEdit(id, value)

        const validateOnChange = shouldValidateOnChange(
          validationMode,
          submitAttemptedRef.current
        )

        if (validateOnChange) {
          if (validationMode === 'onChange' && validationDebounceTime > 0) {
            debounceRef.current = setTimeout(() => {
              validateValue(value, false, true)
            }, validationDebounceTime)
          } else {
            validateValue(value, false, true)
          }
          return
        }
      },
      [
        commitEdit,
        submitAttemptedRef,
        validateValue,
        validationDebounceTime,
        validationMode,
      ]
    )

    const onDisabledChange = syncControls

    useIsomorphicLayoutEffect(
      () => cancelValidation,
      [
        cancelValidation,
        disabled,
        nameProp,
        validate,
        validationMode,
        validationDebounceTime,
      ]
    )

    const resetField = React.useCallback(
      (fromForm = false) => {
        cancelValidation()
        drafts.current.clear()
        resetValues.current.clear()
        editedRef.current = false
        if (isWeb && fromForm) {
          for (const control of controlsRef.current.values()) {
            const input = getInput(control)
            if (
              !isEligibleRegistration(control, formElementRef.current) ||
              !(
                input?.localName === 'textarea' ||
                (input?.localName === 'input' &&
                  !['checkbox', 'radio', 'file'].includes(input.type))
              )
            )
              continue
            const draft = getRegistrationValue(control)
            if (typeof draft === 'string' && draft !== input.value) {
              resetValues.current.set(control, { draft, restored: input.value })
            }
          }
        }
        const active = getActiveControl()
        const value = active && readControl(active)
        initialValueRef.current = value
        hasInitialValueRef.current = controlsRef.current.size > 0
        valueRef.current = value
        setCurrentValue(() => value)
        setFilled(isFilled(value))
        setDirty(false)
        setTouched(false)
        publishValidity({
          state: createDefaultValidityState(),
          value,
          initialValue: value,
          errors: [],
          error: '',
        })
      },
      [cancelValidation, formElementRef, getActiveControl, publishValidity, readControl]
    )
    const recordName = React.useRef(nameProp)
    useIsomorphicLayoutEffect(() => {
      if (recordName.current === nameProp) return
      recordName.current = nameProp
      resetField()
    }, [nameProp, resetField])

    React.useEffect(() => {
      if (!isWeb) return
      const owner = formElementRef.current
      if (!owner) return
      const restore = (event: Event) =>
        queueMicrotask(() => {
          if (!event.defaultPrevented && formElementRef.current === owner)
            resetField(true)
        })
      owner.addEventListener('reset', restore)
      return () => owner.removeEventListener('reset', restore)
    }, [formElementRef, resetField])

    const focusTarget = React.useCallback(() => {
      const target = activeValidationControlRef.current
      return target && isEligibleRegistration(target, formElementRef.current)
        ? target
        : getRepresentativeControl()
    }, [formElementRef, getRepresentativeControl])

    // Keep the position in Form's ordered registry when the validator changes.
    const hasNoEligibleEditor = React.useCallback(
      () => isWeb && controlsRef.current.size > 0 && !getActiveControl(),
      [getActiveControl]
    )
    const validateField = useEvent(() => {
      if (!disabledRef.current && !hasNoEligibleEditor())
        return validateValue(readField(), true)
    })
    const formRegistration = React.useMemo<FormFieldRegistration>(
      () => ({
        get controlRef() {
          return focusTarget()?.controlRef ?? emptyControlRef
        },
        get validityData() {
          return hasNoEligibleEditor()
            ? { state: { valid: null } }
            : formValidityDataRef.current
        },
        get name() {
          return stateRef.current.disabled || hasNoEligibleEditor()
            ? undefined
            : effectiveNameRef.current
        },
        get controlId() {
          return focusTarget()?.id ?? association.controlId
        },
        getValue: readField,
        validate: validateField,
      }),
      [association.controlId, readField, focusTarget, validateField, hasNoEligibleEditor]
    )

    useIsomorphicLayoutEffect(() => {
      return registerFormField(fieldId, formRegistration)
    }, [fieldId, formRegistration, registerFormField])

    const focusControl = React.useCallback(
      (id: string) => {
        if (disabledRef.current) return
        for (const control of controlsRef.current.values()) {
          if (control.id !== id) continue
          if (!isEligibleRegistration(control, formElementRef.current)) return
          if (control.controlRef.current?.focus) {
            control.controlRef.current.focus()
            return
          }
        }
        focusFocusable(id)
      },
      [formElementRef]
    )

    const rootContext = React.useMemo<FieldRootContextValue>(
      () => ({
        state,
        validityData,
        name: effectiveName,
        registerControl,
        focusControl,
        onFocus,
        onBlur,
        onChange,
        onDisabledChange,
      }),
      [
        effectiveName,
        focusControl,
        onBlur,
        onChange,
        onDisabledChange,
        onFocus,
        registerControl,
        state,
        validityData,
      ]
    )
    const linkedChildren = associateParts(children, fieldId, association, state)
    const controlContext = useControlContext(rootContext, association)
    const styleState = getStyleState(state)

    return (
      <FieldStateContext.Provider value={state}>
        <FieldItemContext.Provider value={false}>
          <FieldRootContext.Provider value={rootContext}>
            <AssociationContext.Provider value={association}>
              <FieldControlContext.Provider value={controlContext}>
                <FieldStyledContext.Provider {...styleState}>
                  <FieldFrame
                    {...fieldProps}
                    {...controlContext.dataProps}
                    disabled={disabled}
                    ref={forwardedRef}
                  >
                    {linkedChildren}
                  </FieldFrame>
                </FieldStyledContext.Provider>
              </FieldControlContext.Provider>
            </AssociationContext.Provider>
          </FieldRootContext.Provider>
        </FieldItemContext.Provider>
      </FieldStateContext.Provider>
    )
  }
)

function usePartContexts() {
  const root = React.useContext(FieldRootContext)
  const association = React.useContext(AssociationContext)
  const itemDisabled = React.useContext(FieldItemContext)

  if (!root || !association) {
    throw new Error('Field parts must be rendered inside <Field>.')
  }

  return { root, association, itemDisabled }
}

export type FieldLabelProps = GetProps<typeof FieldLabelFrame>

const FieldLabel = createStyledHOC(
  FieldLabelFrame,
  function FieldLabel(
    {
      id: idProp,
      children: content,
      onPress,
      onMouseDown,
      ...labelProps
    }: FieldLabelProps,
    forwardedRef
  ) {
    const { root, association, itemDisabled } = usePartContexts()
    const children = useFieldChildren(content)
    const generatedId = React.useId().replace(/:/g, '')
    const id = idProp ?? `field-label-${generatedId}`
    const { text, onTextLayout } = useFieldText(
      children,
      labelProps['aria-label'] ?? labelProps.accessibilityLabel,
      getText(children),
      labelProps.onTextLayout
    )
    const disabled = root.state.disabled || itemDisabled

    const plain =
      typeof children === 'string' &&
      !idProp &&
      !forwardedRef &&
      !onPress &&
      !onMouseDown &&
      // The styled wrapper passes this marker even for an unstyled label.
      Object.keys(labelProps).every((key) => key === 'data-disable-theme')
    const declared = association.declaredIds?.has(id)
    useIsomorphicLayoutEffect(() => {
      if (!declared) return association.registerLabel(id, text, plain)
    }, [association.registerLabel, declared, id, text, plain])

    if (floatsLabel && plain && association.embeddedLabel) return null
    if (
      process.env.THESTRALUI_TARGET !== 'web' &&
      isIos &&
      plain &&
      association.horizontal &&
      association.embeddedLabel &&
      getNativeCapabilities().modules.ThestralComponents?.plainLabels
    ) {
      return (
        <View
          id={id}
          accessible
          accessibilityLabel={text}
          accessibilityState={{ disabled }}
          hitSlop={{ top: 12, bottom: 12 }}
          onPress={() => {
            if (!disabled) root.focusControl(association.controlId)
          }}
        >
          <SystemLabel text={children} accessible={false} />
        </View>
      )
    }

    return (
      <FieldLabelFrame
        {...(association.horizontal && association.embeddedLabel && inlineLabelStyle)}
        {...labelProps}
        onTextLayout={onTextLayout}
        {...getDataProps(root.state, disabled)}
        id={id}
        ref={forwardedRef}
        {...(isWeb ? { htmlFor: association.controlId } : undefined)}
        {...(!isWeb && disabled
          ? { accessibilityState: { ...labelProps.accessibilityState, disabled: true } }
          : undefined)}
        onMouseDown={(event: any) => {
          onMouseDown?.(event)
          if (!event.defaultPrevented && event.detail > 1) {
            event.preventDefault()
          }
        }}
        onPress={(event: any) => {
          onPress?.(event)
          if (!isWeb && !disabled && !event?.defaultPrevented) {
            root.focusControl(association.controlId)
          }
        }}
      >
        {children}
      </FieldLabelFrame>
    )
  }
)

export type FieldDescriptionProps = GetProps<typeof FieldDescriptionFrame>

const FieldDescription = createStyledHOC(
  FieldDescriptionFrame,
  function FieldDescription(
    { id: idProp, children: content, ...descriptionProps }: FieldDescriptionProps,
    forwardedRef
  ) {
    const { root, association, itemDisabled } = usePartContexts()
    const children = useFieldChildren(content)
    const generatedId = React.useId().replace(/:/g, '')
    const id = idProp ?? `field-description-${generatedId}`
    const { text, onTextLayout } = useFieldText(
      children,
      descriptionProps['aria-label'] ?? descriptionProps.accessibilityLabel,
      getText(children),
      descriptionProps.onTextLayout
    )
    const disabled = root.state.disabled || itemDisabled

    useMessage(association, id, text)

    return (
      <FieldDescriptionFrame
        {...descriptionProps}
        onTextLayout={onTextLayout}
        {...getDataProps(root.state, disabled)}
        id={id}
        ref={forwardedRef}
      >
        {children}
      </FieldDescriptionFrame>
    )
  }
)

export type FieldErrorProps = GetProps<typeof FieldErrorFrame> & {
  match?: boolean | keyof FieldValidityState
}

const FieldError = createStyledHOC(
  FieldErrorFrame,
  function FieldError(
    { id: idProp, children: content, match, ...errorProps }: FieldErrorProps,
    forwardedRef
  ) {
    const { root, association, itemDisabled } = usePartContexts()
    const children = useFieldChildren(content)
    const generatedId = React.useId().replace(/:/g, '')
    const id = idProp ?? `field-error-${generatedId}`
    const disabled = root.state.disabled || itemDisabled
    const rendered =
      match === true ||
      (!disabled &&
        match !== false &&
        (typeof match === 'string'
          ? Boolean(root.state.validity[match])
          : root.state.valid === false))
    const message = children ?? root.state.errors.join('\n')
    const { text, onTextLayout } = useFieldText(
      message,
      errorProps['aria-label'] ?? errorProps.accessibilityLabel,
      getText(message),
      errorProps.onTextLayout
    )

    useMessage(association, id, text, rendered)
    useErrorAnnouncement(rendered ? text : undefined)

    if (!rendered) {
      return null
    }

    return (
      <FieldErrorFrame
        {...(isWeb && { 'aria-live': 'polite' as const })}
        {...errorProps}
        onTextLayout={onTextLayout}
        {...getDataProps(root.state, disabled)}
        id={id}
        ref={forwardedRef}
      >
        {message}
      </FieldErrorFrame>
    )
  }
)

export type FieldItemProps = GetProps<typeof FieldItemFrame> & {
  disabled?: boolean
}

const FieldItem = createStyledHOC(
  FieldItemFrame,
  function FieldItem(
    { disabled: disabledProp = false, children, ...itemProps }: FieldItemProps,
    forwardedRef
  ) {
    const root = React.useContext(FieldRootContext)
    const parentAssociation = React.useContext(AssociationContext)
    const parentDisabled = React.useContext(FieldItemContext)
    const reactId = React.useId().replace(/:/g, '')
    const association = useAssociation(
      `field-item-${reactId}`,
      itemProps.flexDirection === 'row',
      parentAssociation
    )

    if (!root || !parentAssociation) {
      throw new Error('Field.Item must be rendered inside <Field>.')
    }

    const [reportedDisabled, setReportedDisabled] = React.useState(false)
    const itemDisabled = parentDisabled || disabledProp || reportedDisabled
    const disabled = root.state.disabled || itemDisabled
    const linkedChildren = associateParts(
      children,
      `field-item-${reactId}`,
      association,
      root.state,
      disabled
    )
    const controlContext = useControlContext(
      root,
      association,
      itemDisabled,
      setReportedDisabled
    )
    const styleState = getStyleState(root.state, disabled)

    return (
      <FieldItemContext.Provider value={itemDisabled}>
        <AssociationContext.Provider value={association}>
          <FieldControlContext.Provider value={controlContext}>
            <FieldStyledContext.Provider {...styleState}>
              <FieldItemFrame
                {...itemProps}
                {...controlContext.dataProps}
                disabled={disabled}
                ref={forwardedRef}
              >
                {linkedChildren}
              </FieldItemFrame>
            </FieldStyledContext.Provider>
          </FieldControlContext.Provider>
        </AssociationContext.Provider>
      </FieldItemContext.Provider>
    )
  }
)

export const Field = withStaticProperties(FieldComponent, {
  Label: FieldLabel,
  Description: FieldDescription,
  Error: FieldError,
  Item: FieldItem,
  useFieldState,
  useFieldControl,
})

export namespace Field {
  export type Props = FieldProps
  export type State = FieldState
  export type ValidityState = FieldValidityState
}
