import type { FormValues } from '../form'
import type {
  FieldValidationMode,
  FieldValidationResult,
  FieldValidator,
  FieldValidityState,
  StandardSchemaIssue,
} from './field.types'

export function createDefaultValidityState(
  valid: boolean | null = null
): FieldValidityState {
  return {
    badInput: false,
    customError: false,
    patternMismatch: false,
    rangeOverflow: false,
    rangeUnderflow: false,
    stepMismatch: false,
    tooLong: false,
    tooShort: false,
    typeMismatch: false,
    valueMissing: false,
    valid,
  }
}

export function normalizeNativeValidity(
  state: FieldValidityState,
  showValueMissing: boolean
) {
  if (
    showValueMissing ||
    !state.valueMissing ||
    Object.entries(state).some(
      ([key, value]) => key !== 'valid' && key !== 'valueMissing' && value
    )
  )
    return state
  return { ...state, valueMissing: false, valid: true }
}

export function isFilled(value: unknown) {
  if (value === null || value === undefined || value === false) {
    return false
  }
  if (typeof value === 'string' || Array.isArray(value)) {
    return value.length > 0
  }
  return true
}

export function shouldValidateOnChange(
  mode: FieldValidationMode,
  submitAttempted: boolean
) {
  return mode === 'onChange' || (mode === 'onSubmit' && submitAttempted)
}

function mapResult<T, R>(
  result: T | PromiseLike<T>,
  convert: (value: T) => R
): R | Promise<R> {
  if (typeof (result as PromiseLike<T> | null)?.then === 'function') {
    return Promise.resolve(result).then(convert)
  }
  return convert(result as T)
}

function normalizeFunctionResult(result: FieldValidationResult) {
  if (result === null || result === '') {
    return []
  }
  return Array.isArray(result) ? result.filter(Boolean) : [result]
}

function normalizeSchemaResult(
  result:
    | { value: unknown; issues?: undefined }
    | { issues: ReadonlyArray<StandardSchemaIssue> }
) {
  return result.issues?.map((issue) => issue.message) ?? []
}

export function getValidationResult(
  validator: FieldValidator,
  value: unknown,
  formValues: FormValues
): string[] | Promise<string[]> {
  if ('~standard' in validator) {
    const result = validator['~standard'].validate(value)
    return mapResult(result, normalizeSchemaResult)
  }

  const result = validator(value, formValues)
  return mapResult(result, normalizeFunctionResult)
}

export function createValidationCommitter<Value>(commit: (value: Value) => void) {
  let commitId = 0

  return {
    invalidate() {
      commitId += 1
    },
    run(value: Value | PromiseLike<Value>): Value | Promise<Value> {
      const nextCommitId = ++commitId
      return mapResult(value, (nextValue) => {
        if (nextCommitId === commitId) commit(nextValue)
        return nextValue
      })
    },
  }
}
