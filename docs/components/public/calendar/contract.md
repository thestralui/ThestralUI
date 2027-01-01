---
{
  "family": "calendar",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Calendar component contract

## Purpose

Select one day in an inline calendar. See the [reference and live example](../../../reference/components/calendar/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | The control supplies its own editors and labels. |

## States

| State | Scenario |
| --- | --- |
| moves across New Year in RTL and submits one local noon | [Component](../../../../tests/components/Calendar.web.test.tsx) |
| a declined day leaves the selection empty and status blocks edits | [Component](../../../../tests/components/Calendar.web.test.tsx) |
| a single day stays in the tab order across months | [Browser](../../../../tests/web/Calendar.test.tsx) |
| selects leap day and keeps the platform calendar empty | [Phone](../../../../tests/e2e/native/Calendar.test.ts) |

## Tokens

The active theme provides the background, foreground, border and focus outline. The typography role supplies text metrics.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/calendar.tsx)
- [Fixture](../../../../apps/harness/src/families/CalendarFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/CalendarCase.tsx)
- [Values and form submission](../../../../tests/components/Calendar.web.test.tsx)
- [Browser interaction](../../../../tests/web/Calendar.test.tsx)
- [Phone interaction](../../../../tests/e2e/native/Calendar.test.ts)
