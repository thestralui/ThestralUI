---
{
  "family": "date-range-picker",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# DateRangePicker component contract

## Purpose

Choose two inclusive days and apply them together. See the [reference and live example](../../../reference/components/date-range-picker/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | The control supplies its own editors and labels. |

## States

| State | Scenario |
| --- | --- |
| restarts an interval and accepts two taps on the same day | [Component](../../../../tests/components/DateRangePicker.web.test.tsx) |
| a refused clear leaves both endpoints together in Form | [Component](../../../../tests/components/DateRangePicker.web.test.tsx) |
| crosses New Year with the keyboard and commits both endpoints | [Browser](../../../../tests/web/DateRangePicker.test.tsx) |
| each browser date input bounds the other | [Browser](../../../../tests/web/DateRangePicker.test.tsx) |
| selects a one-day stay and cancels the system chooser | [Phone](../../../../tests/e2e/native/DateRangePicker.test.ts) |

## Tokens

The active theme provides the background, foreground, border and focus outline. The typography role supplies text metrics.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/date-range-picker.tsx)
- [Fixture](../../../../apps/harness/src/families/DateRangePickerFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/DateRangePickerCase.tsx)
- [Values and form submission](../../../../tests/components/DateRangePicker.web.test.tsx)
- [Browser interaction](../../../../tests/web/DateRangePicker.test.tsx)
- [Phone interaction](../../../../tests/e2e/native/DateRangePicker.test.ts)
