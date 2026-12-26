---
{
  "family": "slot",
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

# slot component contract

## Purpose

Public Slot bindings for @thestralui/core.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Required | Supply child content. |

## States

| State | Scenario |
| --- | --- |
| Slot forwards a press to the ticket action | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/slot.generated.md)

## Evidence

- Fixture — [SlotDemoFixture.tsx](../../code/test-app/src/families/SlotDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)
