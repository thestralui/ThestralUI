---
{
  "family": "picker",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Picker component contract

## Purpose

Choose a single option from a menu, wheel or inline list. See the [reference and live example](../../../reference/components/picker/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | The control supplies its own editors and labels. |

## States

| State | Scenario |
| --- | --- |
| duplicate and empty option keys are authoring errors | [Component](../../../../tests/components/Picker.web.test.tsx) |
| a refused choice leaves the accepted key in Form | [Component](../../../../tests/components/Picker.web.test.tsx) |
| one wheel settlement skips the disabled row in the direction of travel | [Browser](../../../../tests/web/Picker.test.tsx) |
| system choices expose disabled options and keep the selected key | [Browser](../../../../tests/web/Picker.test.tsx) |
| chooses a system menu item and steps over a disabled wheel row | [Phone](../../../../tests/e2e/native/Picker.test.ts) |

## Tokens

The active theme provides the background, foreground, border and focus outline. The typography role supplies text metrics.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/picker.tsx)
- [Fixture](../../../../apps/harness/src/families/PickerFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/PickerCase.tsx)
- [Values and form submission](../../../../tests/components/Picker.web.test.tsx)
- [Browser interaction](../../../../tests/web/Picker.test.tsx)
- [Phone interaction](../../../../tests/e2e/native/Picker.test.ts)
