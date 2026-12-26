---
{
  "family": "animate",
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

# animate component contract

## Purpose

Public Animate bindings for thestralui.

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/animate/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Required | Supply child content. |

## States

| State | Scenario |
| --- | --- |
| Animate removes the platform when the details close | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/animate.generated.md)

## Evidence

- Fixture — [AnimateDemoFixture.tsx](../../code/test-app/src/families/AnimateDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)
