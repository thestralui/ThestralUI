---
{
  "family": "dismissable",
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

# dismissable component contract

## Purpose

Public Dismissable bindings for @thestralui/dismissable.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| dismissable body pointer-events survive prop toggles | [DismissableLayerToggle.test.tsx](../../../../tests/web/DismissableLayerToggle.test.tsx) |
| Dismissable keeps a related branch open until Escape | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Test — [DismissableLayerToggle.test.tsx](../../../../tests/web/DismissableLayerToggle.test.tsx)
- Fixture — [DismissableDemoFixture.tsx](../../../../apps/harness/src/families/DismissableDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
