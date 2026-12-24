---
{
  "family": "core",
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

# core component contract

## Purpose

`LayoutMeasurementController` lets a subtree pause layout measurements while its
children remain mounted. `ControlInput` connects a primitive to a platform input
on iOS and Android. On web it renders nothing, leaving the web control in charge.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| LayoutMeasurementController children | Required | Supply the subtree to measure. |
| ControlInput children | None | Pass the component kind and its current value as props. |

## States

| State | Scenario |
| --- | --- |
| ControlInput leaves the web checkbox as the sole control when measurement is disabled | [CoreInput.test.tsx](../../code/test-app/tests/CoreInput.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/core.generated.md)

## Evidence

- Fixture — [CoreInputFixture.tsx](../../code/test-app/src/families/CoreInputFixture.tsx)
- Test — [CoreInput.test.tsx](../../code/test-app/tests/CoreInput.test.tsx)
