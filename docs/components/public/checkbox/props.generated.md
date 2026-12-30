# checkbox public props

## `thestralui/checkbox:Checkbox`, `thestralui/checkbox:CheckboxFrame`, `thestralui/native:Checkbox`, `thestralui/native:CheckboxFrame`, `thestralui/web:Checkbox`, `thestralui/web:CheckboxFrame`, `thestralui:Checkbox`, `thestralui:CheckboxFrame`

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

## `thestralui/checkbox:Checkbox.Indicator`, `thestralui/checkbox:CheckboxIndicator`, `thestralui/native:Checkbox.Indicator`, `thestralui/native:CheckboxIndicator`, `thestralui/unstyled:Checkbox.Indicator`, `thestralui/web:Checkbox.Indicator`, `thestralui/web:CheckboxIndicator`, `thestralui:Checkbox.Indicator`, `thestralui:CheckboxIndicator`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `active?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `activeStyle?` | `StylePiece \| undefined` |
| `forceMount?` | `boolean \| undefined` |

## `thestralui/native:CheckboxContext`, `thestralui/native:CheckboxContext.Provider`, `thestralui/unstyled:CheckboxContext`, `thestralui/unstyled:CheckboxContext.Provider`, `thestralui/web:CheckboxContext`, `thestralui/web:CheckboxContext.Provider`, `thestralui:CheckboxContext`, `thestralui:CheckboxContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `{ checked: CheckedState; disabled?: boolean \| undefined; }` |

## `thestralui/native:CheckboxContext.Consumer`, `thestralui/unstyled:CheckboxContext.Consumer`, `thestralui/web:CheckboxContext.Consumer`, `thestralui:CheckboxContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: { checked: CheckedState; disabled?: boolean \| undefined; }) => ReactNode` |

## `thestralui/native:CheckboxIndicatorFrame`, `thestralui/unstyled:CheckboxIndicatorFrame`, `thestralui/web:CheckboxIndicatorFrame`, `thestralui:CheckboxIndicatorFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `active?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |

## `thestralui/native:CheckboxStyledContext`, `thestralui/unstyled:CheckboxStyledContext`, `thestralui/web:CheckboxStyledContext`, `thestralui:CheckboxStyledContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `CheckboxStyle & { Indicator?: ComponentType<{ name: "check" \| "minus"; }> \| undefined; }` |

## `thestralui/native:CheckboxStyledContext.Provider`, `thestralui/unstyled:CheckboxStyledContext.Provider`, `thestralui/web:CheckboxStyledContext.Provider`, `thestralui:CheckboxStyledContext.Provider`

| Property | Type |
| --- | --- |
| `Indicator?` | `ComponentType<{ name: "check" \| "minus"; }> \| undefined` |
| `active?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `disabled?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| `value` | `CheckboxStyle & { Indicator?: ComponentType<{ name: "check" \| "minus"; }> \| undefined; }` |

## `thestralui/native:CheckboxStyledContext.Consumer`, `thestralui/unstyled:CheckboxStyledContext.Consumer`, `thestralui/web:CheckboxStyledContext.Consumer`, `thestralui:CheckboxStyledContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: CheckboxStyle & { Indicator?: ComponentType<{ name: "check" \| "minus"; }> \| undefined; }) => ReactNode` |

## `thestralui/unstyled:Checkbox`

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

## `thestralui/unstyled:CheckboxFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `active?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `disabled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
