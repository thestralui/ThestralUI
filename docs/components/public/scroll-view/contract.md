---
{
  "family": "scroll-view",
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

# scroll-view component contract

## Purpose

Cross-platform ScrollView with ThestralUI props

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/scroll-view/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| ScrollView ref has scrollTo method | [ScrollViewRef.test.tsx](../../../../tests/web/ScrollViewRef.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [ScrollViewRefCase.tsx](../../../../apps/harness/src/usecases/ScrollViewRefCase.tsx)
- Test — [ScrollViewRef.test.tsx](../../../../tests/web/ScrollViewRef.test.tsx)
