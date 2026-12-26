---
{
  "family": "anchor",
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

# anchor component contract

## Purpose

Link to external websites

Usage and composition examples appear in [2.0.0.mdx](../../docs/reference/components/anchor/2.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| styled anchor passes non-styled attributes through | [StyledAnchor.test.tsx](../../code/test-app/tests/StyledAnchor.test.tsx) |
| Anchor opens the project in a separate tab | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/anchor.generated.md)

## Evidence

- Test — [StyledAnchor.test.tsx](../../code/test-app/tests/StyledAnchor.test.tsx)
- Fixture — [AnchorDemoFixture.tsx](../../code/test-app/src/families/AnchorDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)
