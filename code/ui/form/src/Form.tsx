import type {
  ThestralUIElement,
  ThestralUIEventDetails,
  ViewProps,
} from '@thestralui/core'
import {
  createStyledContext,
  createStyledHOC,
  html,
  isWeb,
  styled,
  useConfiguration,
  useComposedRefs,
  View,
} from '@thestralui/core'
import { focusFocusable } from '@thestralui/focusable'
import { composeEventHandlers, withStaticProperties } from '@thestralui/helpers'
import * as React from 'react'

const FORM_NAME = 'Form'
const EMPTY_ERRORS: FormErrors = {}

export type FormValidationMode = 'onSubmit' | 'onBlur' | 'onChange'
export type FormErrors = Record<string, string | string[]>
export type FormValues = Record<string, any>

export type FormFieldRegistration = {
  name?: string
  controlId?: string
  controlRef: React.MutableRefObject<any>
  getValue: () => unknown
  validate: () => void
  validityData: {
    state: {
      valid: boolean | null
    }
  }
}

type FormRegistryContextValue = {
  validationMode: FormValidationMode
  errors: FormErrors
  formElementRef: React.MutableRefObject<HTMLFormElement | null>
  submitAttemptedRef: React.MutableRefObject<boolean>
  clearErrors: (name?: string) => void
  getValues: () => FormValues
  registerField: (id: string, registration: FormFieldRegistration) => () => void
}

const defaultSubmitAttemptedRef = { current: false }
const defaultFormElementRef = { current: null }

export const FormRegistryContext = React.createContext<FormRegistryContextValue>({
  validationMode: 'onSubmit',
  errors: EMPTY_ERRORS,
  formElementRef: defaultFormElementRef,
  submitAttemptedRef: defaultSubmitAttemptedRef,
  clearErrors: () => {},
  getValues: () => ({}),
  registerField: () => () => {},
})

export const useFormRegistryContext = () => React.useContext(FormRegistryContext)

type FormTriggerContextValue = {
  onSubmit?: (event?: unknown) => unknown
}

export const FormContext = createStyledContext<FormTriggerContextValue>(
  {
    onSubmit: undefined,
  },
  'Form'
)

export const { useStyledContext: useFormContext, Provider: FormProvider } = FormContext

export const FormFrame = styled(View, {
  displayName: FORM_NAME,
  render: 'form',
})

const FormTriggerFrame = styled(View, {
  displayName: 'FormTrigger',
})

export interface FormTriggerProps extends ViewProps {
  scope?: string
}

export const FormTrigger = createStyledHOC(
  FormTriggerFrame,
  (props: FormTriggerProps, forwardedRef) => {
    const { scope, children, onPress, ...triggerProps } = props
    const context = useFormContext(scope)
    const disabled = useConfiguration().fieldsetDisabled || triggerProps.disabled
    const trigger = React.useRef<ThestralUIElement>(null)
    const composed = useComposedRefs(forwardedRef, trigger)

    const content = (
      <FormTriggerFrame
        role={triggerProps.accessibilityRole == null ? 'button' : undefined}
        {...(isWeb && !triggerProps.asChild && { minWidth: 24, minHeight: 24 })}
        {...triggerProps}
        ref={isWeb ? composed : forwardedRef}
        {...(disabled && { disabled: true, 'aria-disabled': true })}
        onPress={
          disabled ? undefined : composeEventHandlers(onPress, context.onSubmit as any)
        }
      >
        {children}
      </FormTriggerFrame>
    )
    if (!isWeb) return content
    // A div or slotted button cannot establish the form's default submitter.
    // Route the implicit click through the same host so user vetoes still run.
    return (
      <>
        {content}
        <html.button
          type="submit"
          hidden
          style={{ display: 'none' }}
          tabIndex={-1}
          disabled={disabled}
          onClick={(event) => {
            event.preventDefault()
            const host = trigger.current
            if (host && 'click' in host) host.click()
          }}
        />
      </>
    )
  }
)

export type FormSubmitEventDetails = ThestralUIEventDetails<
  'submit' | 'trigger-press',
  unknown
>

export interface FormActions {
  validate: (fieldName?: string) => void
}

type FormExtraProps<FormValue extends FormValues = FormValues> = {
  scope?: string
  validationMode?: FormValidationMode
  errors?: FormErrors
  actionsRef?: React.RefObject<FormActions | null>
  onSubmit?: (values: FormValue, details: FormSubmitEventDetails) => void | Promise<void>
}

export type FormProps<FormValue extends FormValues = FormValues> = Omit<
  ViewProps,
  'onSubmit'
> &
  FormExtraProps<FormValue>

function hasError(errors: FormErrors, name?: string) {
  if (!name || !Object.hasOwn(errors, name)) {
    return false
  }
  const error = errors[name]
  return Array.isArray(error) ? error.some((message) => message.trim()) : !!error?.trim()
}

function sameMessages(a: FormErrors[string] | undefined, b: FormErrors[string]) {
  return (
    a === b ||
    (Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((message, index) => message === b[index]))
  )
}

const FormComponent = createStyledHOC(
  FormFrame,
  function Form(
    {
      scope,
      validationMode = 'onSubmit',
      errors: externalErrors,
      actionsRef,
      onSubmit,
      ...props
    }: FormExtraProps,
    forwardedRef
  ) {
    const registryRef = React.useRef(new Map<string, FormFieldRegistration>())
    const formElementRef = React.useRef<HTMLFormElement | null>(null)
    const composedRef = React.useMemo(() => {
      // Styled hosts report detach as null. Forward a React 19 callback's
      // disposer instead of calling that callback again with a null host.
      let dispose: (() => void) | undefined
      return (node: ThestralUIElement | null) => {
        formElementRef.current = isWeb && node instanceof HTMLFormElement ? node : null
        if (typeof forwardedRef === 'function') {
          if (node === null && dispose) {
            const cleanup = dispose
            dispose = undefined
            cleanup()
          } else {
            const result = forwardedRef(node)
            dispose = typeof result === 'function' ? result : undefined
          }
        } else if (forwardedRef) forwardedRef.current = node
      }
    }, [forwardedRef])
    const submittedRef = React.useRef<number | null>(null)
    const responseTrigger = React.useRef<HTMLElement | null>(null)
    const [settled, setSettled] = React.useState(0)
    const [failure, setFailure] = React.useState<{ reason: unknown }>()
    const submitAttemptedRef = React.useRef(false)
    const pendingSubmitDetailsRef = React.useRef<FormSubmitEventDetails | null>(null)
    const onSubmitRef = React.useRef(onSubmit)
    onSubmitRef.current = onSubmit

    const [errors, setErrors] = React.useState<FormErrors>(externalErrors ?? EMPTY_ERRORS)
    const errorsRef = React.useRef(errors)
    errorsRef.current = errors

    const previousErrors = React.useRef(externalErrors)
    React.useEffect(() => {
      const previous = previousErrors.current
      previousErrors.current = externalErrors
      const next = { ...externalErrors }
      // A new submission can reject the next answer with the same message.
      // Only ignore duplicate props outside a pending server response.
      for (const name of Object.keys(next)) {
        if (
          submittedRef.current === null &&
          !Object.hasOwn(errorsRef.current, name) &&
          sameMessages(previous?.[name], next[name])
        )
          delete next[name]
      }
      errorsRef.current = next
      setErrors(next)
    }, [externalErrors])

    const registerField = React.useCallback(
      (id: string, registration: FormFieldRegistration) => {
        registryRef.current.set(id, registration)
        return () => {
          if (registryRef.current.get(id) === registration) {
            registryRef.current.delete(id)
          }
        }
      },
      []
    )

    const getValues = React.useCallback(() => {
      const groups = new Map<string, unknown[]>()
      for (const field of registryRef.current.values()) {
        const name = field.name
        if (!name) continue
        const values = groups.get(name)
        if (values) values.push(field.getValue())
        else groups.set(name, [field.getValue()])
      }
      return Object.fromEntries(
        Array.from(groups, ([name, values]) => [
          name,
          values.length === 1 ? values[0] : values,
        ])
      )
    }, [])

    const clearErrors = React.useCallback((name?: string) => {
      responseTrigger.current = null
      if (!name || !hasError(errorsRef.current, name)) {
        return
      }
      const next = { ...errorsRef.current }
      delete next[name]
      errorsRef.current = next
      setErrors(next)
    }, [])

    const focusFirstInvalid = React.useCallback((serverOnly = false) => {
      let hasInvalid = false

      for (const field of registryRef.current.values()) {
        if (
          !hasError(errorsRef.current, field.name) &&
          (serverOnly || field.validityData.state.valid !== false)
        ) {
          continue
        }

        hasInvalid = true
        const control = field.controlRef.current as {
          focus?: () => void
          select?: () => void
          tagName?: string
          closest?: (selector: string) => Element | null
          matches?: (selector: string) => boolean
        } | null

        if (control?.focus) {
          if (isWeb && control.closest?.('[hidden],[inert]')) continue
          control.focus()
          if (isWeb && control.matches && !control.matches(':focus')) continue
          if (isWeb && (control.tagName === 'INPUT' || control.tagName === 'TEXTAREA')) {
            control.select?.()
          }
          return true
        }

        if (!isWeb && field.controlId) {
          // Request focus only. The default label action can toggle a control.
          focusFocusable(field.controlId, false)
          return true
        }
      }

      return hasInvalid
    }, [])

    const submitSequence = React.useRef(0)
    React.useEffect(
      () => () => {
        submitSequence.current++
      },
      []
    )

    React.useEffect(() => {
      const owner = formElementRef.current
      if (!owner) return
      const reset = (event: Event) =>
        queueMicrotask(() => {
          if (event.defaultPrevented || formElementRef.current !== owner) return
          submitSequence.current++
          submittedRef.current = null
          responseTrigger.current = null
          submitAttemptedRef.current = false
          errorsRef.current = EMPTY_ERRORS
          setErrors(EMPTY_ERRORS)
        })
      owner.addEventListener('reset', reset)
      return () => owner.removeEventListener('reset', reset)
    }, [])

    const performSubmit = React.useCallback(
      (details: FormSubmitEventDetails) => {
        submitAttemptedRef.current = true
        responseTrigger.current = null

        submittedRef.current = null
        const sequence = ++submitSequence.current
        const pending: Promise<unknown>[] = []
        for (const field of registryRef.current.values()) {
          // Third-party registrations may validate synchronously. Field returns
          // a promise for async validators, resolving false if superseded.
          const validation: unknown = field.validate()
          if (validation instanceof Promise) pending.push(validation)
        }

        function finish() {
          if (sequence !== submitSequence.current || focusFirstInvalid()) return
          submittedRef.current = sequence
          const result = onSubmitRef.current?.(getValues(), details)
          const complete = () => {
            if (sequence === submitSequence.current) setSettled(sequence)
          }
          if (result) {
            void Promise.resolve(result).then(complete, (reason: unknown) => {
              if (sequence !== submitSequence.current) return
              submittedRef.current = null
              setFailure({ reason })
            })
          } else {
            // A synchronous caller may deliver errors through props on a
            // later render. Only return focus if it stayed on this submitter.
            if (isWeb && details.trigger instanceof HTMLElement) {
              const trigger = details.trigger
              if (
                trigger.matches(':focus') ||
                trigger.ownerDocument.activeElement === trigger.ownerDocument.body
              ) {
                responseTrigger.current = trigger
              }
            }
            complete()
          }
        }

        if (!pending.length) finish()
        else
          void Promise.all(pending).then((committed) => {
            if (!committed.includes(false)) finish()
          })
      },
      [focusFirstInvalid, getValues]
    )

    const requestSubmit = React.useCallback(
      (event?: any) => {
        event?.preventDefault?.()
        const details: FormSubmitEventDetails = {
          reason: 'trigger-press',
          event: event?.nativeEvent ?? event,
          trigger: event?.currentTarget,
        }

        const form = formElementRef.current
        if (isWeb && form && HTMLFormElement.prototype.requestSubmit) {
          pendingSubmitDetailsRef.current = details
          // Native submission dispatches synchronously. An intercepted request
          // must not leave this activation attached to a future submission.
          try {
            HTMLFormElement.prototype.requestSubmit.call(form)
          } finally {
            pendingSubmitDetailsRef.current = null
          }
          return
        }

        performSubmit(details)
      },
      [performSubmit]
    )

    React.useEffect(() => {
      const pending = submittedRef.current
      if (pending === null) {
        const trigger = responseTrigger.current
        if (trigger && Object.keys(errorsRef.current).length) {
          responseTrigger.current = null
          if (
            trigger.isConnected &&
            (trigger.matches(':focus') ||
              trigger.ownerDocument.activeElement === trigger.ownerDocument.body)
          ) {
            focusFirstInvalid(true)
          }
        }
        return
      }
      // An empty intermediate response carries no focus target. Stop watching
      // once the matching callback settles or a server error takes focus.
      if (focusFirstInvalid(true)) {
        responseTrigger.current = null
        submittedRef.current = null
      } else if (pending === settled) submittedRef.current = null
    }, [externalErrors, focusFirstInvalid, settled])

    React.useImperativeHandle(
      actionsRef,
      () => ({
        validate(fieldName?: string) {
          for (const field of registryRef.current.values()) {
            if (!fieldName || field.name === fieldName) field.validate()
          }
        },
      }),
      []
    )

    const registryContext = React.useMemo<FormRegistryContextValue>(
      () => ({
        validationMode,
        errors,
        formElementRef,
        submitAttemptedRef,
        clearErrors,
        getValues,
        registerField,
      }),
      [clearErrors, errors, getValues, registerField, validationMode]
    )

    // Deliver rejected requests to the nearest error boundary, just like a
    // rendering failure, without leaving a detached rejection in the host.
    if (failure) throw failure.reason

    return (
      <FormRegistryContext.Provider value={registryContext}>
        <FormProvider scope={scope} onSubmit={requestSubmit}>
          <FormFrame
            {...(props as any)}
            ref={composedRef}
            noValidate
            onSubmit={(event: any) => {
              if (isWeb && event.target !== event.currentTarget) return
              event.preventDefault()
              const pendingDetails = pendingSubmitDetailsRef.current
              pendingSubmitDetailsRef.current = null
              performSubmit(
                pendingDetails ?? {
                  reason: 'submit',
                  event: event.nativeEvent ?? event,
                  trigger: event.nativeEvent?.submitter,
                }
              )
            }}
          />
        </FormProvider>
      </FormRegistryContext.Provider>
    )
  }
)

type FormComponentType = <FormValue extends FormValues = FormValues>(
  props: FormProps<FormValue> & { ref?: React.Ref<any> }
) => React.ReactElement

export const Form = withStaticProperties(FormComponent as FormComponentType, {
  Trigger: FormTrigger,
})

export namespace Form {
  export type Actions = FormActions
  export type Errors = FormErrors
  export type Props<FormValue extends FormValues = FormValues> = FormProps<FormValue>
  export type SubmitEventDetails = FormSubmitEventDetails
  export type ValidationMode = FormValidationMode
  export type Values<FormValue extends FormValues = FormValues> = FormValue
}
