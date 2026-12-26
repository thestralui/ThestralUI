---
{
  "family": "spacer",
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

# spacer component contract

## Purpose

Spacer reserves layout space horizontally, vertically, or in both directions. Its size accepts a numeric dimension or a space token from the active configuration.

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/spacer/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| Spacer separates order items from their quantity and total | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/spacer.generated.md)

## Evidence

- Fixture — [SpacerDemoFixture.tsx](../../code/test-app/src/families/SpacerDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)
