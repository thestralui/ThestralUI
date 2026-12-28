---
{
  "family": "checkbox",
  "status": "draft",
  "since": "3.3.3",
  "owner": "thestral-ui",
  "platforms": [
    "native",
    "web"
  ],
  "rendering": "client-only"
}
---

# checkbox component contract

## Purpose

Toggle state in forms

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/checkbox/3.0.0.mdx).

### Native controls

Set `native` on `Checkbox` to use a Material 3 `MaterialCheckBox` on Android or an HTML checkbox on web. On iOS, UIKit has no checkbox, so a button draws the corresponding SF Symbol. All three support `checked="indeterminate"`. Use `onCheckedChange` for changes. On mobile, a custom indicator, `forceMount`, a custom active style or theme, a long-press handler or `asChild` uses the drawn React checkbox and warns in development.

Use `native="ios"`, `native="android"` or `native={["mobile"]}` to limit the request to specific platforms.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Indicator` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Indicator element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |

## States

| State | Scenario |
| --- | --- |
| toggles a directly styled checkbox on native | [Checkbox.native.test.tsx](../../code/ui/components-test/Checkbox.native.test.tsx) |
| theme passes through createStyledHOC | [StyledCheckboxTheme.test.tsx](../../code/test-app/tests/StyledCheckboxTheme.test.tsx) |
| Checkbox turns off optional reminders | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/checkbox.generated.md)

## Evidence

- Fixture — [CheckboxFixture.tsx](../../code/test-app/src/families/CheckboxFixture.tsx)
- Test — [Checkbox.native.test.tsx](../../code/ui/components-test/Checkbox.native.test.tsx)
- Test — [StyledCheckboxTheme.test.tsx](../../code/test-app/tests/StyledCheckboxTheme.test.tsx)
- Fixture — [CheckboxDemoFixture.tsx](../../code/test-app/src/families/CheckboxDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)
