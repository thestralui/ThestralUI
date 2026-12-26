---
{
  "family": "visually-hidden",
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

# visually-hidden component contract

## Purpose

Hide content accessibly

Usage and composition examples appear in [2.0.0.mdx](../../docs/reference/components/visually-hidden/2.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| VisuallyHidden reveals the itinerary descriptions on request | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/visually-hidden.generated.md)

## Evidence

- Fixture — [VisuallyHiddenDemoFixture.tsx](../../code/test-app/src/families/VisuallyHiddenDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)
