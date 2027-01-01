---
{
  "family": "timeline",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Timeline component contract

## Purpose

Present an ordered history with optional local dates and times. See the [reference and live example](../../../reference/components/timeline/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | Timeline renders the content supplied through its props. |

## States

| State | Scenario |
| --- | --- |
| preserves the order of 200 events and formats dates without a progress bar | [Component](../../../../tests/components/Timeline.web.test.tsx) |
| shows both histories and replaces a failed request after retry | [Phone](../../../../tests/e2e/native/Timeline.test.ts) |
| reads events in order and retries with the keyboard | [Browser](../../../../tests/web/Timeline.test.tsx) |

## Tokens

The active theme supplies text and surface colors. Text follows the configured typography and the reader’s text size.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/timeline.tsx)
- [Fixture](../../../../apps/harness/src/families/TimelineFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/TimelineCase.tsx)
- [Component tests](../../../../tests/components/Timeline.web.test.tsx)
- [Browser interaction](../../../../tests/web/Timeline.test.tsx)
- [Phone flow](../../../../tests/e2e/native/Timeline.test.ts)
