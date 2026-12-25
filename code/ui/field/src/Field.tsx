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
  useMessages,
  useConfiguration,
  View,
  withStaticProperties,
} from '@thestralui/core'
import { useFieldText } from './useFieldText'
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
  labelId?: string
  labelText?: string
  messageIds: string[]
  messageTexts: string[]
  registerControlId: (id: string) => () => void
  registerLabel: (id: string, text?: string, plain?: boolean) => () => void
  registerEditor: () => () => void
  embeddedLabel?: string
  horizontal: boolean
  registerMessage: (id: string, text?: string) => () => void
}

const AssociationContext = React.createContext<AssociationContextValue | null>(null)
const FieldRootContext = React.createContext<FieldRootContextValue | null>(null)
const FieldItemContext = React.createContext(false)

type FieldRootContextValue = {
  state: FieldState
  validityData: FieldValidityData
  name?: string
  rootDisabled: boolean
  registerControl: (
    registration: FieldControlRegistration,
    controlDisabled?: () => boolean
  ) => () => void
  onFocus: (id: string) => void
  onBlur: (id: string, value?: unknown) => void
  onChange: (id: string, value: unknown) => void
  onDisabledChange: (disabled: boolean) => void
}

function getText(children: React.ReactNode): string | undefined {
  const text: string[] = []

  React.Children.forEach(children, (child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      text.push(String(child))
      return
    }
    if (React.isValidElement<{ children?: React.ReactNode }>(child)) {
      const nested = getText(child.props.children)
      if (nested) {
        text.push(nested)
      }
    }
  })

  return text.join(' ').trim() || undefined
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
    () => new Map<symbol, { id: string; text?: string }>()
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

  const registerControlId = React.useCallback(
    (id: string) => register(controls, id),
    [controls]
  )
  const registerLabel = React.useCallback(
    (id: string, text?: string, plain?: boolean) => register(labels, { id, text, plain }),
    [labels]
  )
  const registerEditor = React.useCallback(() => register(editors, true), [editors])
  const registerMessage = React.useCallback(
    (id: string, text?: string) => register(descriptions, { id, text }),
    [descriptions]
  )

  const controlId = Array.from(controls.values()).at(-1) ?? defaultControlId
  const label = Array.from(labels.values()).at(-1)
  const messages = Array.from(descriptions.values())

  return {
    controlId,
    labelId: [parent?.labelId, label?.id].filter(Boolean).join(' ') || undefined,
    labelText: [parent?.labelText, label?.text].filter(Boolean).join(' ') || undefined,
    messageIds: Array.from(
      new Set([...(parent?.messageIds ?? []), ...messages.map((message) => message.id)])
    ),
    messageTexts: [
      ...(parent?.messageTexts ?? []),
      ...messages.flatMap((message) => (message.text ? [message.text] : [])),
    ],
    registerControlId,
    registerLabel,
    registerEditor,
    horizontal,
    embeddedLabel:
      editors.size === 1 && labels.size === 1 && label?.plain ? label.text : undefined,
    registerMessage,
  } satisfies AssociationContextValue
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
  isItem = false
) {
  const { registerControlId } = association
  const { registerControl: registerWithRoot } = root
  const disabled = root.state.disabled || itemDisabled
  const controlIdRef = React.useRef(association.controlId)
  const registrationDisabledRef = React.useRef(root.rootDisabled || itemDisabled)
  controlIdRef.current = association.controlId
  registrationDisabledRef.current = root.rootDisabled || itemDisabled
  const registerControl = React.useCallback(
    (registration: FieldControlRegistration) => {
      const id = registration.id ?? controlIdRef.current
      const unregisterId = registerControlId(id)
      const nextRegistration = {
        ...registration,
        id,
        get disabled() {
          return registrationDisabledRef.current || registration.disabled
        },
      }
      const unregisterControl = registerWithRoot(
        nextRegistration,
        isItem ? undefined : () => !!registration.disabled
      )

      return () => {
        unregisterControl()
        unregisterId()
      }
    },
    [registerControlId, registerWithRoot, isItem]
  )

  return React.useMemo<FieldControlContextValue>(
    () => ({
      name: root.name,
      disabled,
      ariaProps: {
        id: association.controlId,
        ...(isWeb
          ? {
              'aria-labelledby': association.labelId,
              'aria-describedby': association.messageIds.join(' ') || undefined,
              'aria-invalid': root.state.valid === false ? true : undefined,
            }
          : {
              accessibilityLabel: association.labelText,
              accessibilityHint: association.messageTexts.join(' ') || undefined,
              accessibilityState: disabled ? { disabled: true } : undefined,
            }),
      },
      dataProps: getDataProps(root.state, disabled),
      onFocus: () => root.onFocus(association.controlId),
      onBlur: (value) => root.onBlur(association.controlId, value),
      onChange: (value) => root.onChange(association.controlId, value),
      onDisabledChange: isItem ? () => {} : root.onDisabledChange,
      registerControl,
    }),
    [
      association.controlId,
      association.labelId,
      association.labelText,
      association.messageIds,
      association.messageTexts,
      disabled,
      isItem,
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

function hasError(errors: string | string[] | undefined) {
  return Array.isArray(errors) ? errors.length > 0 : Boolean(errors)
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
    const reportsDisabledRef = React.useRef(
      new WeakMap<FieldControlRegistration, () => boolean>()
    )
    const activeControlRef = React.useRef<FieldControlRegistration | undefined>(undefined)
    const activeValidationControlRef = React.useRef<FieldControlRegistration | undefined>(
      undefined
    )
    const formControlRef = React.useRef<any>(null)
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
    const dirtyRef = React.useRef(false)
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
      effectiveName && effectiveName in formErrors ? formErrors[effectiveName] : undefined
    const externalErrors = Array.isArray(externalError)
      ? externalError
      : externalError
        ? [externalError]
        : []
    const externallyInvalid = invalid || hasError(externalError)
    const externallyInvalidRef = React.useRef(externallyInvalid)
    externallyInvalidRef.current = externallyInvalid
    const valid = externallyInvalid ? false : disabled ? null : validityData.state.valid
    formValidityDataRef.current.state.valid = disabled
      ? null
      : externallyInvalid
        ? false
        : validityData.state.valid
    const errors = externalErrors.length ? externalErrors : validityData.errors
    const error = errors[0] ?? ''

    const state = React.useMemo<FieldState>(
      () => ({
        name: effectiveName,
        value: currentValue,
        error,
        errors,
        validity: validityData.state,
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
      if (control.getValue) return control.getValue()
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

    const syncControlDisabled = React.useCallback(() => {
      let nextDisabled = false
      for (const registration of controlsRef.current.values()) {
        // Never feed the inherited disabled state back into the parent.
        const ownDisabled = reportsDisabledRef.current.get(registration)
        if (ownDisabled) nextDisabled = ownDisabled()
      }
      setControlDisabled(nextDisabled)
    }, [])

    const getRepresentativeControl = React.useCallback(() => {
      let fallback: FieldControlRegistration | undefined

      for (const registration of controlsRef.current.values()) {
        const input = getInput(registration)
        if (!isEligibleRegistration(registration, formElementRef.current)) {
          continue
        }
        fallback ??= registration
        if (
          canValidateInput(input)
            ? !input.validity.valid
            : registration.required && !isFilled(readControl(registration))
        ) {
          return registration
        }
      }

      return fallback ?? getActiveControl()
    }, [formElementRef, getActiveControl, readControl])

    const clearCustomValidity = React.useCallback(() => {
      for (const registration of controlsRef.current.values()) {
        const input = getInput(registration)
        if (canValidateInput(input)) {
          input.setCustomValidity('')
        }
      }
    }, [])

    const setCustomValidity = React.useCallback(
      (message: string) => {
        for (const registration of controlsRef.current.values()) {
          if (!isEligibleRegistration(registration, formElementRef.current)) {
            continue
          }
          const input = getInput(registration)
          if (canValidateInput(input)) {
            input.setCustomValidity(message)
          }
        }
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
          : externallyInvalidRef.current
            ? false
            : data.state.valid
        validityDataRef.current = data
        setCurrentValue(data.value)
        setValidityData(data)
      },
      [clearCustomValidity, setCustomValidity]
    )
    publishValidityRef.current = publishValidity

    const validateValue = React.useCallback(
      (value: unknown, submit = false, fromChange = false) => {
        if (debounceRef.current) {
          clearTimeout(debounceRef.current)
          debounceRef.current = undefined
        }

        const showValueMissing = dirtyRef.current || submit || submitAttemptedRef.current

        if (fromChange) {
          clearCustomValidity()
        }

        const representative = getRepresentativeControl()
        activeValidationControlRef.current = representative
        formControlRef.current = representative?.controlRef.current ?? null
        const input = representative && getInput(representative)
        let nativeState = createDefaultValidityState(true)
        let nativeMessage = ''

        if (canValidateInput(input)) {
          nativeState = getNativeValidity(input, showValueMissing)
          nativeMessage = nativeState.valid === false ? input.validationMessage : ''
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
            state: createDefaultValidityState(true),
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
            result.then(makeValidityData)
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

    const registerControl = React.useCallback(
      (registration: FieldControlRegistration, controlDisabled?: () => boolean) => {
        const source = Symbol()
        controlsRef.current.set(source, registration)
        if (controlDisabled) reportsDisabledRef.current.set(registration, controlDisabled)
        activeControlRef.current = getActiveControl()
        formControlRef.current = activeControlRef.current?.controlRef.current ?? null
        const value = getRegistrationValue(registration)
        valueRef.current = value
        setCurrentValue(value)

        if (!hasInitialValueRef.current) {
          hasInitialValueRef.current = true
          initialValueRef.current = value
          validityDataRef.current = {
            ...validityDataRef.current,
            initialValue: value,
          }
          setValidityData(validityDataRef.current)
        }

        if (!nameProp && registration.name) {
          setRegisteredName(registration.name)
        }
        setFilled(isFilled(value))
        syncControlDisabled()

        return () => {
          controlsRef.current.delete(source)
          if (registration.id) drafts.current.delete(registration.id)
          if (focusedId.current === registration.id) {
            focusedId.current = null
            setFocused(false)
          }
          activeControlRef.current = getActiveControl()
          activeValidationControlRef.current = undefined
          formControlRef.current = activeControlRef.current?.controlRef.current ?? null
          const next = activeControlRef.current
          const nextValue =
            next?.id && drafts.current.has(next.id)
              ? drafts.current.get(next.id)
              : getRegistrationValue(next)
          valueRef.current = nextValue
          setCurrentValue(nextValue)
          setFilled(isFilled(nextValue))
          if (!nameProp) {
            setRegisteredName(next?.name)
          }
          syncControlDisabled()
        }
      },
      [getActiveControl, nameProp, syncControlDisabled]
    )

    // Controlled adapters can publish a new getter value in a passive effect.
    // Read after their effects, once per owner update. Rereading after our own
    // state change would loop for getters that return a fresh array.
    React.useEffect(() => {
      const active = getActiveControl()
      if (!active?.getValue) return
      const value = active.getValue()
      if (active.id) drafts.current.delete(active.id)
      if (Object.is(value, valueRef.current)) return
      valueRef.current = value
      setCurrentValue(value)
      setFilled(isFilled(value))
    }, [children, getActiveControl])

    const onFocus = React.useCallback((id: string) => {
      focusedId.current = id
      setFocused(true)
    }, [])

    const onBlur = React.useCallback(
      (id: string, value = valueRef.current) => {
        if (focusedId.current && focusedId.current !== id) return
        focusedId.current = null
        valueRef.current = value
        setCurrentValue(value)
        setTouched(true)
        setFocused(false)
        if (validationMode === 'onBlur') {
          validateValue(value)
        }
      },
      [validateValue, validationMode]
    )

    const onChange = React.useCallback(
      (id: string, value: unknown) => {
        drafts.current.set(id, value)
        valueRef.current = value
        setCurrentValue(value)
        validationCommitterRef.current!.invalidate()
        if (debounceRef.current) {
          clearTimeout(debounceRef.current)
          debounceRef.current = undefined
        }
        const nextDirty = !Object.is(value, initialValueRef.current)
        dirtyRef.current = nextDirty
        setDirty(nextDirty)
        setFilled(isFilled(value))
        clearFormErrors(effectiveNameRef.current)

        const validateOnChange = shouldValidateOnChange(
          validationMode,
          submitAttemptedRef.current
        )

        if (validateOnChange) {
          if (
            validationMode === 'onChange' &&
            validationDebounceTime > 0 &&
            value !== ''
          ) {
            debounceRef.current = setTimeout(() => {
              validateValue(value, false, true)
            }, validationDebounceTime)
          } else {
            validateValue(value, false, true)
          }
          return
        }

        if (stateRef.current.valid === false) {
          const required = Array.from(controlsRef.current.values()).some(
            (registration) =>
              registration.required &&
              isEligibleRegistration(registration, formElementRef.current)
          )
          if (required && !isFilled(value) && dirtyRef.current) {
            validateValue(value)
            return
          }

          clearCustomValidity()
          publishValidity({
            state: createDefaultValidityState(true),
            error: '',
            errors: [],
            value,
            initialValue: initialValueRef.current,
          })
        }
      },
      [
        clearFormErrors,
        clearCustomValidity,
        formElementRef,
        publishValidity,
        submitAttemptedRef,
        validateValue,
        validationDebounceTime,
        validationMode,
      ]
    )

    const onDisabledChange = React.useCallback((nextDisabled: boolean) => {
      setControlDisabled(nextDisabled)
    }, [])

    React.useEffect(() => {
      return () => {
        validationCommitterRef.current?.invalidate()
        if (debounceRef.current) {
          clearTimeout(debounceRef.current)
        }
      }
    }, [])

    const formRegistration = React.useMemo<FormFieldRegistration>(
      () => ({
        controlRef: formControlRef,
        validityData: formValidityDataRef.current,
        get name() {
          return stateRef.current.disabled ? undefined : effectiveNameRef.current
        },
        get controlId() {
          return (
            activeValidationControlRef.current?.id ??
            getRepresentativeControl()?.id ??
            association.controlId
          )
        },
        getValue: readField,
        validate() {
          if (!disabledRef.current) return validateValue(readField(), true)
        },
      }),
      [association.controlId, readField, getRepresentativeControl, validateValue]
    )

    React.useEffect(() => {
      return registerFormField(fieldId, formRegistration)
    }, [fieldId, formRegistration, registerFormField])

    const rootContext = React.useMemo<FieldRootContextValue>(
      () => ({
        state,
        validityData,
        name: effectiveName,
        rootDisabled: disabledProp,
        registerControl,
        onFocus,
        onBlur,
        onChange,
        onDisabledChange,
      }),
      [
        disabledProp,
        effectiveName,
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
    { id: idProp, children, onPress, onMouseDown, ...labelProps }: FieldLabelProps,
    forwardedRef
  ) {
    const { root, association, itemDisabled } = usePartContexts()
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
            if (!disabled) focusFocusable(association.controlId)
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
        {...(!isWeb && disabled ? { accessibilityState: { disabled: true } } : undefined)}
        onMouseDown={(event: any) => {
          onMouseDown?.(event)
          if (!event.defaultPrevented && event.detail > 1) {
            event.preventDefault()
          }
        }}
        onPress={(event: any) => {
          onPress?.(event)
          if (!isWeb && !event?.defaultPrevented) {
            focusFocusable(association.controlId)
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
    { id: idProp, children, ...descriptionProps }: FieldDescriptionProps,
    forwardedRef
  ) {
    const { root, association, itemDisabled } = usePartContexts()
    const generatedId = React.useId().replace(/:/g, '')
    const id = idProp ?? `field-description-${generatedId}`
    const { text, onTextLayout } = useFieldText(
      children,
      descriptionProps['aria-label'] ?? descriptionProps.accessibilityLabel,
      getText(children),
      descriptionProps.onTextLayout
    )
    const disabled = root.state.disabled || itemDisabled

    const declared = association.declaredIds?.has(id)
    useIsomorphicLayoutEffect(() => {
      if (!declared) return association.registerMessage(id, text)
    }, [association.registerMessage, declared, id, text])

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
    { id: idProp, children, match, ...errorProps }: FieldErrorProps,
    forwardedRef
  ) {
    const { root, association, itemDisabled } = usePartContexts()
    const generatedId = React.useId().replace(/:/g, '')
    const id = idProp ?? `field-error-${generatedId}`
    const disabled = root.state.disabled || itemDisabled
    const rendered =
      match === true ||
      (!disabled &&
        (typeof match === 'string'
          ? Boolean(root.validityData.state[match])
          : root.state.valid === false))
    const message = children ?? root.state.errors.join('\n')
    const { text, onTextLayout } = useFieldText(
      message,
      errorProps['aria-label'] ?? errorProps.accessibilityLabel,
      getText(message),
      errorProps.onTextLayout
    )

    const declared = association.declaredIds?.has(id)
    useIsomorphicLayoutEffect(() => {
      if (rendered && !declared) return association.registerMessage(id, text)
    }, [association.registerMessage, declared, id, rendered, text])

    if (!rendered) {
      return null
    }

    return (
      <FieldErrorFrame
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
    const reactId = React.useId().replace(/:/g, '')
    const association = useAssociation(
      `field-item-${reactId}`,
      itemProps.flexDirection === 'row',
      parentAssociation
    )

    if (!root || !parentAssociation) {
      throw new Error('Field.Item must be rendered inside <Field>.')
    }

    const disabled = root.state.disabled || disabledProp
    const linkedChildren = associateParts(
      children,
      `field-item-${reactId}`,
      association,
      root.state,
      disabled
    )
    const controlContext = useControlContext(root, association, disabledProp, true)
    const styleState = getStyleState(root.state, disabled)

    return (
      <FieldItemContext.Provider value={disabledProp}>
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
