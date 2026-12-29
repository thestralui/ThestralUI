# form public props

## `thestralui/form:Form`, `thestralui/native:Form`, `thestralui/unstyled:Form`, `thestralui/web:Form`, `thestralui:Form`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `actionsRef?` | `RefObject<FormActions \| null> \| undefined` |
| `errors?` | `FormErrors \| undefined` |
| `onSubmit?` | `((values: FormValue, details: { reason: "submit" \| "trigger-press"; event: unknown; trigger: unknown; }) => void \| Promise<void>) \| undefined` |
| `ref?` | `Ref<any> \| undefined` |
| `scope?` | `string \| undefined` |
| `validationMode?` | `FormValidationMode \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/form:Form.Trigger`, `thestralui/form:FormTrigger`, `thestralui/native:Form.Trigger`, `thestralui/native:FormTrigger`, `thestralui/unstyled:Form.Trigger`, `thestralui/unstyled:FormTrigger`, `thestralui/web:Form.Trigger`, `thestralui/web:FormTrigger`, `thestralui:Form.Trigger`, `thestralui:FormTrigger`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |

## `thestralui/form:FormContext`, `thestralui/native:FormContext`, `thestralui/unstyled:FormContext`, `thestralui/web:FormContext`, `thestralui:FormContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `FormTriggerContextValue` |

## `thestralui/form:FormContext.Provider`, `thestralui/form:FormProvider`, `thestralui/native:FormContext.Provider`, `thestralui/native:FormProvider`, `thestralui/unstyled:FormContext.Provider`, `thestralui/unstyled:FormProvider`, `thestralui/web:FormContext.Provider`, `thestralui/web:FormProvider`, `thestralui:FormContext.Provider`, `thestralui:FormProvider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `onSubmit?` | `((event?: unknown) => unknown) \| undefined` |
| `scope?` | `string \| undefined` |
| `value` | `FormTriggerContextValue` |

## `thestralui/form:FormContext.Consumer`, `thestralui/native:FormContext.Consumer`, `thestralui/unstyled:FormContext.Consumer`, `thestralui/web:FormContext.Consumer`, `thestralui:FormContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: FormTriggerContextValue) => ReactNode` |

## `thestralui/form:FormFrame`, `thestralui/native:FormFrame`, `thestralui/unstyled:FormFrame`, `thestralui/web:FormFrame`, `thestralui:FormFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).


## `thestralui/form:FormRegistryContext`, `thestralui/form:FormRegistryContext.Provider`, `thestralui/native:FormRegistryContext`, `thestralui/native:FormRegistryContext.Provider`, `thestralui/unstyled:FormRegistryContext`, `thestralui/unstyled:FormRegistryContext.Provider`, `thestralui/web:FormRegistryContext`, `thestralui/web:FormRegistryContext.Provider`, `thestralui:FormRegistryContext`, `thestralui:FormRegistryContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `FormRegistryContextValue` |

## `thestralui/form:FormRegistryContext.Consumer`, `thestralui/native:FormRegistryContext.Consumer`, `thestralui/unstyled:FormRegistryContext.Consumer`, `thestralui/web:FormRegistryContext.Consumer`, `thestralui:FormRegistryContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: FormRegistryContextValue) => ReactNode` |
