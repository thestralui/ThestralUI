---
{
  "family": "radio-group",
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

# radio-group component contract

## Purpose

Use in a form to allow selecting one option from multiple

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/radio-group/3.0.0.mdx).

### Native controls

Set `native` on `RadioGroup` to use `MaterialRadioButton` for each item on Android or HTML radio inputs on web. UIKit has no radio button, so iOS draws a selection accessory in an inline list. Give each item an accessible label and use `onValueChange` for changes. On mobile, a custom indicator, `forceMount`, a custom active style or theme, a long-press handler or `asChild` uses the drawn React item and warns in development.

Use `native="ios"`, `native="android"` or `native={["mobile"]}` to limit the request to specific platforms.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Indicator` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Indicator element. |
| `Item` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Item element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |

## States

| State | Scenario |
| --- | --- |
| does not forward theme interaction props to the DOM | [RadioGroup.web.test.tsx](../../../../code/ui/components-test/RadioGroup.web.test.tsx) |
| RadioGroup shows the benefit of a business fare | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [RadioGroupFixture.tsx](../../../../apps/harness/src/families/RadioGroupFixture.tsx)
- Test — [RadioGroup.web.test.tsx](../../../../code/ui/components-test/RadioGroup.web.test.tsx)
- Fixture — [RadioGroupDemoFixture.tsx](../../../../apps/harness/src/families/RadioGroupDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
