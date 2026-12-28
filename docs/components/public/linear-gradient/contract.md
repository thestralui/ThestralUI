---
{
  "family": "linear-gradient",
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

# linear-gradient component contract

## Purpose

Linear gradients that work with ThestralUI style props

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/linear-gradient/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| LinearGradient reverses the elevation scale | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [LinearGradientFixture.tsx](../../../../apps/harness/src/families/LinearGradientFixture.tsx)
- Fixture — [LinearGradientDemoFixture.tsx](../../../../apps/harness/src/families/LinearGradientDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
