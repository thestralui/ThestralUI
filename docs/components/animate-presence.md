---
{
  "family": "animate-presence",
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

# animate-presence component contract

## Purpose

Public AnimatePresence bindings for thestralui.

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/animate-presence/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | Required by `thestralui:PresenceChild`, `@thestralui/animate-presence:PresenceChild`, `@thestralui/ui:PresenceChild`. Other bindings accept an empty child list. |

## States

| State | Scenario |
| --- | --- |
| scenario 01: enter animation should animate opacity from 0 to 1 | [AnimatePresenceEnterExit.animated.test.tsx](../../code/test-app/tests/AnimatePresenceEnterExit.animated.test.tsx) |
| AnimatePresence replaces the empty state with a saved article | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/animate-presence.generated.md)

## Evidence

- Test — [AnimatePresenceEnterExit.animated.test.tsx](../../code/test-app/tests/AnimatePresenceEnterExit.animated.test.tsx)
- Fixture — [AnimatePresenceDemoFixture.tsx](../../code/test-app/src/families/AnimatePresenceDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)
