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

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/dismissable/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| dismissable body pointer-events survive prop toggles | [DismissableLayerToggle.test.tsx](../../code/test-app/tests/DismissableLayerToggle.test.tsx) |
| Dismissable keeps a related branch open until Escape | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/dismissable.generated.md)

## Evidence

- Test — [DismissableLayerToggle.test.tsx](../../code/test-app/tests/DismissableLayerToggle.test.tsx)
- Fixture — [DismissableDemoFixture.tsx](../../code/test-app/src/families/DismissableDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)
