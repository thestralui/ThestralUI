# checkbox public props

## `@thestralui/checkbox:Checkbox`, `@thestralui/ui:Checkbox`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `active?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `activeStyle?` | `StylePiece \| undefined` |
| `activeTheme?` | `string \| null \| undefined` |
| `checked?` | `CheckedState \| undefined` |
| `defaultChecked?` | `CheckedState \| undefined` |
| `form?` | `string \| undefined` |
| `labelledBy?` | `string \| undefined` |
| `native?` | `NativeValue \| undefined` |
| `onCheckedChange?` | `((checked: CheckedState) => void) \| undefined` |
| `required?` | `boolean \| undefined` |
| `value?` | `string \| undefined` |

## `@thestralui/checkbox:Checkbox.Indicator`, `@thestralui/ui:Checkbox.Indicator`, `thestralui:Checkbox.Indicator`, `thestralui:CheckboxIndicator`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `active?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `activeStyle?` | `StylePiece \| undefined` |
| `forceMount?` | `boolean \| undefined` |

## `@thestralui/checkbox:CheckboxContext`, `@thestralui/checkbox:CheckboxContext.Provider`, `@thestralui/ui:CheckboxContext`, `@thestralui/ui:CheckboxContext.Provider`, `thestralui:CheckboxContext`, `thestralui:CheckboxContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `{ checked: CheckedState; disabled?: boolean \| undefined; }` |

## `@thestralui/checkbox:CheckboxContext.Consumer`, `@thestralui/ui:CheckboxContext.Consumer`, `thestralui:CheckboxContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: { checked: CheckedState; disabled?: boolean \| undefined; }) => ReactNode` |

## `@thestralui/checkbox:CheckboxFrame`, `@thestralui/ui:CheckboxFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `active?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `disabled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |

## `@thestralui/checkbox:CheckboxIndicatorFrame`, `@thestralui/ui:CheckboxIndicatorFrame`, `thestralui:CheckboxIndicatorFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `active?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |

## `@thestralui/checkbox:CheckboxStyledContext`, `@thestralui/ui:CheckboxStyledContext`, `thestralui:CheckboxStyledContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `CheckboxStyle & { Indicator?: ComponentType<{ name: "check" \| "minus"; }> \| undefined; }` |

## `@thestralui/checkbox:CheckboxStyledContext.Provider`, `@thestralui/ui:CheckboxStyledContext.Provider`, `thestralui:CheckboxStyledContext.Provider`

| Property | Type |
| --- | --- |
| `Indicator?` | `ComponentType<{ name: "check" \| "minus"; }> \| undefined` |
| `active?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `disabled?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| `value` | `CheckboxStyle & { Indicator?: ComponentType<{ name: "check" \| "minus"; }> \| undefined; }` |

## `@thestralui/checkbox:CheckboxStyledContext.Consumer`, `@thestralui/ui:CheckboxStyledContext.Consumer`, `thestralui:CheckboxStyledContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: CheckboxStyle & { Indicator?: ComponentType<{ name: "check" \| "minus"; }> \| undefined; }) => ReactNode` |

## `thestralui:Checkbox`, `thestralui:CheckboxFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `active?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `activeStyle?` | `StylePiece \| undefined` |
| `activeTheme?` | `string \| null \| undefined` |
| `checked?` | `CheckedState \| undefined` |
| `defaultChecked?` | `CheckedState \| undefined` |
| `disabled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `form?` | `string \| undefined` |
| `labelledBy?` | `string \| undefined` |
| `native?` | `NativeValue<NativePlatform> \| undefined` |
| `onCheckedChange?` | `((checked: CheckedState) => void) \| undefined` |
| `required?` | `boolean \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<CheckboxSize \| undefined>> \| undefined` |
| `value?` | `string \| undefined` |
