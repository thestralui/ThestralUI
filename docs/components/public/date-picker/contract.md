---
{
  "family": "date-picker",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# DatePicker component contract

## Purpose

Choose a local date, time, or both. See the [reference and live example](../../../reference/components/date-picker/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | The control supplies its own editors and labels. |

## States

| State | Scenario |
| --- | --- |
| a leap day preserves hidden time and clamps the last legal minute | [Component](../../../../tests/components/DatePicker.web.test.tsx) |
| a declined platform edit leaves the accepted Date in Form | [Component](../../../../tests/components/DatePicker.web.test.tsx) |
| pages across a leap year and restores focus after cancelling | [Browser](../../../../tests/web/DatePicker.test.tsx) |
| a compact dialog applies the chosen day once | [Browser](../../../../tests/web/DatePicker.test.tsx) |
| discards cancelled days and applies a leap day | [Phone](../../../../tests/e2e/native/DatePicker.test.ts) |

## Tokens

The active theme provides the background, foreground, border and focus outline. The typography role supplies text metrics.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/date-picker.tsx)
- [Fixture](../../../../apps/harness/src/families/DatePickerFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/DatePickerCase.tsx)
- [Values and form submission](../../../../tests/components/DatePicker.web.test.tsx)
- [Browser interaction](../../../../tests/web/DatePicker.test.tsx)
- [Phone interaction](../../../../tests/e2e/native/DatePicker.test.ts)
