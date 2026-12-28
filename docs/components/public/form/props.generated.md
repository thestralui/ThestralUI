# form public props

## `@thestralui/form:Form`, `@thestralui/ui:Form`, `thestralui:Form`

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

## `@thestralui/form:Form.Trigger`, `@thestralui/form:FormTrigger`, `@thestralui/ui:Form.Trigger`, `@thestralui/ui:FormTrigger`, `thestralui:Form.Trigger`, `thestralui:FormTrigger`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |

## `@thestralui/form:FormContext`, `@thestralui/ui:FormContext`, `thestralui:FormContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `FormTriggerContextValue` |

## `@thestralui/form:FormContext.Provider`, `@thestralui/form:FormProvider`, `@thestralui/ui:FormContext.Provider`, `@thestralui/ui:FormProvider`, `thestralui:FormContext.Provider`, `thestralui:FormProvider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `onSubmit?` | `((event?: unknown) => unknown) \| undefined` |
| `scope?` | `string \| undefined` |
| `value` | `FormTriggerContextValue` |

## `@thestralui/form:FormContext.Consumer`, `@thestralui/ui:FormContext.Consumer`, `thestralui:FormContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: FormTriggerContextValue) => ReactNode` |

## `@thestralui/form:FormFrame`, `@thestralui/ui:FormFrame`, `thestralui:FormFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).


## `@thestralui/form:FormRegistryContext`, `@thestralui/form:FormRegistryContext.Provider`, `@thestralui/ui:FormRegistryContext`, `@thestralui/ui:FormRegistryContext.Provider`, `thestralui:FormRegistryContext`, `thestralui:FormRegistryContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `FormRegistryContextValue` |

## `@thestralui/form:FormRegistryContext.Consumer`, `@thestralui/ui:FormRegistryContext.Consumer`, `thestralui:FormRegistryContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: FormRegistryContextValue) => ReactNode` |
