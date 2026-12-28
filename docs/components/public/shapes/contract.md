---
{
  "family": "shapes",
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

# shapes component contract

## Purpose

Easy to use Square and Circle

Usage and composition examples appear in [2.0.0.mdx](../../../reference/components/shapes/2.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| scenario 02: circle badge enter animation | [AnimatePresenceEnterExit.animated.test.tsx](../../../../tests/web/AnimatePresenceEnterExit.animated.test.tsx) |
| Shapes explains three levels of trail difficulty | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [ShapesFixture.tsx](../../../../apps/harness/src/families/ShapesFixture.tsx)
- Test — [AnimatePresenceEnterExit.animated.test.tsx](../../../../tests/web/AnimatePresenceEnterExit.animated.test.tsx)
- Fixture — [ShapesDemoFixture.tsx](../../../../apps/harness/src/families/ShapesDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
