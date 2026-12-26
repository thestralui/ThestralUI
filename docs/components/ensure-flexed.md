---
{
  "family": "ensure-flexed",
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

# ensure-flexed component contract

## Purpose

Public EnsureFlexed bindings for thestralui.

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/ensure-flexed/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| EnsureFlexed measures a narrower delivery column | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/ensure-flexed.generated.md)

## Evidence

- Fixture — [EnsureFlexedDemoFixture.tsx](../../code/test-app/src/families/EnsureFlexedDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)
